import { BadRequest } from 'http-errors';
import { toLower } from 'lodash';
import { LessThan } from 'typeorm';
import { AppDataSource } from '../../createConnection';
import CampaignSend from '../../entities/CampaignSend';
import MailingListMember from '../../entities/MailingListMember';
import CampaignSendStatus from '../../enum/CampaignSendStatus';
import Collection from '../../enum/Collection';
import EmailCampaignType from '../../enum/EmailCampaignType';
import StoryState from '../../enum/StoryState';
import EmailService from './EmailService';
import EmailStreamType from './templates/EmailStreamType';
import Senders from './templates/Senders';

const BULK_SEND_LIMIT = 250;

// For sending email marketing newsletters/blast campaigns
class EmailCampaignService {
  async enqueueEmailCampaign(
    template: string,
    livemode: boolean,
    sendOn: Date,
    campaignType: EmailCampaignType
  ): Promise<void> {
    if (sendOn < new Date()) {
      throw new Error('Cannot schedule email campaign in the past');
    }
    if (!(await EmailService.templateExists(template, livemode))) {
      throw new BadRequest(`Email template "${template}" does not exist`);
    }

    const sendParams = [template, livemode, sendOn, CampaignSendStatus.PENDING];

    switch (campaignType) {
      case EmailCampaignType.NEWSLETTER:
        await AppDataSource.query(
          `
          INSERT INTO campaign_sends (address, template, livemode, send_on, status)
          SELECT address, $1, $2, $3, $4 FROM mailing_list_members
          ON CONFLICT DO NOTHING
        `,
          sendParams
        );
        break;
      case EmailCampaignType.STORY:
        // Postgres points are (x, y), stored here as (lng, lat).
        await AppDataSource.query(
          `
          INSERT INTO campaign_sends (address, template, livemode, send_on, status, template_context)
          SELECT DISTINCT ON (stories.storyteller_email)
            stories.storyteller_email, $1, $2, $3, $4,
            jsonb_build_object(
              'storyPhotoIdentifier', stories.photo,
              'storyLat', effective_geocodes_view.lng_lat[1],
              'storyLng', effective_geocodes_view.lng_lat[0],
              'storyAddress', effective_addresses_view.address
            )
          FROM stories
          JOIN effective_geocodes_view ON effective_geocodes_view.identifier = stories.photo
          LEFT JOIN effective_addresses_view ON effective_addresses_view.identifier = stories.photo
          WHERE stories.state = $5
            AND stories.storyteller_email IS NOT NULL
            AND effective_geocodes_view.lng_lat IS NOT NULL
            AND effective_geocodes_view.collection = $6
          ON CONFLICT DO NOTHING
        `,
          [...sendParams, StoryState.PUBLISHED, Collection.FOURTIES]
        );
        break;
    }
  }

  async addToMailingList(
    address: string,
    source: string | null
  ): Promise<void> {
    const normalizeEmail = toLower(address);
    await AppDataSource.getRepository(MailingListMember)
      .createQueryBuilder()
      .insert()
      .values({
        address: normalizeEmail,
        source: source,
      })
      .orIgnore()
      .execute();
  }

  async sendPendingEmails(livemode: boolean): Promise<void> {
    const toSend = await AppDataSource.transaction(
      async (transactionalEntityManager) => {
        const toSend = await transactionalEntityManager
          .getRepository(CampaignSend)
          .createQueryBuilder('campaign_send')
          .setLock('pessimistic_write')
          .where({
            status: CampaignSendStatus.PENDING,
            livemode: livemode,
            sendOn: LessThan(new Date()),
          })
          .limit(BULK_SEND_LIMIT)
          .getMany();

        await transactionalEntityManager
          .getRepository(CampaignSend)
          .createQueryBuilder()
          .update()
          .set({ status: CampaignSendStatus.SENDING })
          .whereInIds(toSend.map((s) => s.id))
          .execute();

        return toSend;
      }
    );

    const templatedEmailData = toSend.map((send) => ({
      templateAlias: send.template,
      from: Senders.PERSONAL,
      streamType: EmailStreamType.BROADCAST,
      to: send.address,

      templateContext: send.templateContext ?? {},
      metadata: { sendId: `${send.id}`, template: send.template },
    }));

    const results = await EmailService.sendBulkTemplateEmail(
      templatedEmailData,
      livemode
    );

    // update the status of each send
    for (const [index, result] of results.entries()) {
      const send = toSend[index];
      if (result.code === 0) {
        send.status = CampaignSendStatus.SENT;
      } else {
        send.status = CampaignSendStatus.FAILED;
      }
      send.result = result;
    }

    await AppDataSource.getRepository(CampaignSend).save(toSend);
  }
}

export default new EmailCampaignService();
