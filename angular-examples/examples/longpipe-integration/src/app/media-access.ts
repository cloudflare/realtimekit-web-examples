import type RealtimeKitClient from '@cloudflare/realtimekit';

// These checks mirror when the UI Kit hides <rtk-camera-toggle> and <rtk-mic-toggle>.
// Each function returns a message explaining why the media is unavailable,
// or null when the participant can use it.

function getStageMessage(meeting: RealtimeKitClient, feature: string) {
  const stageStatus = meeting.stage?.status;

  if (stageStatus === 'REQUESTED_TO_JOIN_STAGE') {
    return `Your request to join the stage is pending. ${feature} will be available once you are on stage.`;
  }
  if (stageStatus === 'OFF_STAGE') {
    return `You are not on stage. Join the stage to use ${feature.toLowerCase()}.`;
  }
  return null;
}

export function getVideoAccessMessage(meeting: RealtimeKitClient) {
  const { canProduceVideo } = meeting.self.permissions;
  const noPermission =
    'You do not have permission to use your camera in this meeting, so video effects are not available.';

  if (meeting.meta.viewType === 'AUDIO_ROOM') {
    return 'This is an audio-only meeting, so video effects are not available.';
  }
  if (canProduceVideo === 'NOT_ALLOWED') return noPermission;

  return (
    getStageMessage(meeting, 'Video effects') ||
    (canProduceVideo !== 'ALLOWED' ? noPermission : null)
  );
}

export function getAudioAccessMessage(meeting: RealtimeKitClient) {
  const { canProduceAudio } = meeting.self.permissions;
  const noPermission =
    'You do not have permission to use your microphone in this meeting, so noise removal is not available.';

  if (canProduceAudio === 'NOT_ALLOWED') return noPermission;

  return (
    getStageMessage(meeting, 'Noise removal') ||
    (canProduceAudio !== 'ALLOWED' ? noPermission : null)
  );
}
