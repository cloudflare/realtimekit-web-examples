// These checks mirror when the UI Kit hides <rtk-camera-toggle> and <rtk-mic-toggle>.
// Each function returns a message explaining why the media is unavailable,
// or null when the participant can use it.

function getStageMessage(meeting, feature) {
  const stageStatus = meeting.stage?.status;

  if (stageStatus === 'REQUESTED_TO_JOIN_STAGE') {
    return `Your request to join the stage is pending. ${feature} will be available once you are on stage.`;
  }
  if (stageStatus === 'OFF_STAGE') {
    return `You are not on stage. Join the stage to use ${feature.toLowerCase()}.`;
  }
  return null;
}

export function getVideoAccessMessage(meeting) {
  const { canProduceVideo } = meeting.self.permissions;

  if (meeting.meta.viewType === 'AUDIO_ROOM') {
    return 'This is an audio-only meeting, so video effects are not available.';
  }
  if (canProduceVideo === 'NOT_ALLOWED') {
    return 'You do not have permission to use your camera in this meeting, so video effects are not available.';
  }
  return (
    getStageMessage(meeting, 'Video effects') ||
    (canProduceVideo !== 'ALLOWED'
      ? 'You do not have permission to use your camera in this meeting, so video effects are not available.'
      : null)
  );
}

export function getAudioAccessMessage(meeting) {
  const { canProduceAudio } = meeting.self.permissions;

  if (canProduceAudio === 'NOT_ALLOWED') {
    return 'You do not have permission to use your microphone in this meeting, so noise removal is not available.';
  }
  return (
    getStageMessage(meeting, 'Noise removal') ||
    (canProduceAudio !== 'ALLOWED'
      ? 'You do not have permission to use your microphone in this meeting, so noise removal is not available.'
      : null)
  );
}
