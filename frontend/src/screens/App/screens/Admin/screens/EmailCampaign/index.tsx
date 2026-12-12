import React, { useState } from 'react';
import { EmailCampaignType } from 'screens/App/shared/types/EmailCampaign';
import Button from 'shared/components/Button';
import Checkbox from 'shared/components/Checkbox';
import Modal from 'shared/components/Modal';
import Select from 'shared/components/Select';
import TextInput from 'shared/components/TextInput';
import stylesheet from './EmailCampaign.less';
import useEmailCampaignStore from './stores/EmailCampaignStore';

const DATE_FORMATTER = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'full',
  timeStyle: 'full',
});

const CAMPAIGN_TYPES: Record<
  EmailCampaignType,
  { label: string; audience: string }
> = {
  [EmailCampaignType.NEWSLETTER]: {
    label: 'Newsletter to the mailing list',
    audience: 'the whole mailing list',
  },
  [EmailCampaignType.STORY]: {
    label: '1940s story photo to each storyteller',
    audience: 'everyone with a published story on a 1940s photo',
  },
};

export default function EmailCampaign(): React.JSX.Element {
  const {
    template,
    campaignType,
    livemode,
    sendOn,
    isLoading,
    isSent,
    error,
    setTemplate,
    setCampaignType,
    setLivemode,
    setSendOn,
    send,
  } = useEmailCampaignStore();
  const [isConfirming, setIsConfirming] = useState(false);
  const [isLiveConfirmed, setIsLiveConfirmed] = useState(false);

  const closeConfirmation = (): void => {
    setIsConfirming(false);
    setIsLiveConfirmed(false);
  };

  return (
    <div className={stylesheet.container}>
      <h1>Send an Email Campaign</h1>
      <TextInput
        placeholder="Template name"
        size={40}
        value={template}
        onChange={(e) => setTemplate(e.target.value.trim())}
      />
      <Select
        value={campaignType}
        onChange={(e) => setCampaignType(e.target.value as EmailCampaignType)}
      >
        {Object.entries(CAMPAIGN_TYPES).map(([type, { label }]) => (
          <option key={type} value={type}>
            {label}
          </option>
        ))}
      </Select>
      <label className={stylesheet.checkboxLabel}>
        <Checkbox
          checked={livemode}
          onChange={(e) => setLivemode(e.target.checked)}
        />
        Live mode
      </label>
      <TextInput
        type="datetime-local"
        value={sendOn}
        onChange={(e) => setSendOn(e.target.value)}
      />
      <Button
        buttonStyle="primary"
        onClick={() => setIsConfirming(true)}
        disabled={!template || !sendOn}
      >
        Send
      </Button>
      {isConfirming && (
        <Modal isOpen onRequestClose={closeConfirmation} size="small">
          <div className={stylesheet.confirmation}>
            <div>
              Send template “{template}” on{' '}
              {DATE_FORMATTER.format(new Date(sendOn))}
              {livemode
                ? ` to ${CAMPAIGN_TYPES[campaignType].audience}`
                : ' in test mode'}
              ?
            </div>
            {livemode && (
              <label className={stylesheet.checkboxLabel}>
                <Checkbox
                  checked={isLiveConfirmed}
                  onChange={(e) => setIsLiveConfirmed(e.target.checked)}
                  disabled={isLoading}
                />
                I understand this emails real subscribers
              </label>
            )}
            <div className={stylesheet.buttons}>
              <Button
                buttonStyle="primary"
                onClick={() => void send().then(closeConfirmation)}
                disabled={(livemode && !isLiveConfirmed) || isLoading}
              >
                {isLoading ? 'Sending…' : 'Confirm send'}
              </Button>
              <Button
                buttonStyle="secondary"
                onClick={closeConfirmation}
                disabled={isLoading}
              >
                Cancel
              </Button>
            </div>
          </div>
        </Modal>
      )}
      {isSent && <div>Campaign scheduled.</div>}
      {error && <div className={stylesheet.error}>{error}</div>}
    </div>
  );
}
