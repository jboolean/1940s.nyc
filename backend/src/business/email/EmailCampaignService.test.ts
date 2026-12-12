import { AppDataSource } from '../../createConnection';
import CampaignSendStatus from '../../enum/CampaignSendStatus';
import EmailCampaignType from '../../enum/EmailCampaignType';
import EmailCampaignService from './EmailCampaignService';
import EmailService from './EmailService';

jest.mock('./EmailService', () => ({
  __esModule: true,
  default: {
    templateExists: jest.fn(),
    sendBulkTemplateEmail: jest.fn(),
  },
}));

jest.mock('../../createConnection', () => ({
  AppDataSource: {
    query: jest.fn(),
    transaction: jest.fn(),
    getRepository: jest.fn(),
  },
}));

const SEND_ON = new Date('2100-01-01');

beforeEach(() => {
  jest.clearAllMocks();
});

it('rejects a campaign whose template does not exist', async () => {
  jest.mocked(EmailService.templateExists).mockResolvedValue(false);
  await expect(
    EmailCampaignService.enqueueEmailCampaign(
      'missing',
      false,
      SEND_ON,
      EmailCampaignType.NEWSLETTER
    )
  ).rejects.toMatchObject({
    status: 400,
    message: 'Email template "missing" does not exist',
  });
  expect(AppDataSource.query).not.toHaveBeenCalled();
});

it.each([
  [
    EmailCampaignType.NEWSLETTER,
    'FROM mailing_list_members',
    ['t', true, SEND_ON, CampaignSendStatus.PENDING],
  ],
  [
    EmailCampaignType.STORY,
    'JOIN stories ON stories.storyteller_email = mailing_list_members.address',
    ['t', true, SEND_ON, CampaignSendStatus.PENDING, 'published', '1940'],
  ],
])(
  'enqueues a %s campaign from its audience',
  async (campaignType, fromClause, params) => {
    jest.mocked(EmailService.templateExists).mockResolvedValue(true);

    await EmailCampaignService.enqueueEmailCampaign(
      't',
      true,
      SEND_ON,
      campaignType
    );

    expect(AppDataSource.query).toHaveBeenCalledWith(
      expect.stringContaining(fromClause),
      params
    );
  }
);

it.each([
  [
    { storyPhotoIdentifier: 'p1', storyLat: 40.7, storyLng: -73.9 },
    { storyPhotoIdentifier: 'p1', storyLat: 40.7, storyLng: -73.9 },
  ],
  [null, {}],
])(
  'sends a campaign row with context %j as template context %j',
  async (templateContext, expected) => {
    const send = {
      id: 1,
      address: 'a@example.com',
      template: 't',
      templateContext,
    };
    jest.mocked(AppDataSource.transaction).mockResolvedValue([send]);
    jest
      .mocked(AppDataSource.getRepository)
      .mockReturnValue({ save: jest.fn() } as never);
    jest
      .mocked(EmailService.sendBulkTemplateEmail)
      .mockResolvedValue([{ code: 0 }] as never);

    await EmailCampaignService.sendPendingEmails(false);

    expect(EmailService.sendBulkTemplateEmail).toHaveBeenCalledWith(
      [expect.objectContaining({ templateContext: expected })],
      false
    );
  }
);
