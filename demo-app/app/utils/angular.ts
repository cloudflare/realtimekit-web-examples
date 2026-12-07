const env = import.meta.env.VITE_ENV;
const angularExamplesDomain =
  env === "production"
    ? "angular-examples.realtime.cloudflare.com"
    : "angular-examples.staging.realtime.cloudflare.com";
const sampleFiles = [
  {
    name: "default-meeting",
    platform: "web",
    id: "angular-examples/default-meeting-ui",
    url: `https://${angularExamplesDomain}/default-meeting-ui`,
    usecase: "all",
    preset: "",
    picture: "https://rtk-assets.realtime.cloudflare.com/examples/Video%20Calling%20App%20-%20React.png",
    description: "A default Angular meeting UI showcasing the standard RealtimeKit meeting experience.",
    githubUrl: "https://github.com/cloudflare/realtimekit-web-examples/tree/main/angular-examples/examples/default-meeting-ui",
    blogUrl:"",
  },
  {
    name: "create-your-own-ui",
    platform: "web",
    id: "angular-examples/create-your-own-ui",
    url: `https://${angularExamplesDomain}/create-your-own-ui`,
    usecase: "video",
    preset: "Video Call Host Demo",
    githubUrl: "https://github.com/cloudflare/realtimekit-web-examples/tree/main/angular-examples/examples/create-your-own-ui",
    picture: "https://rtk-assets.realtime.cloudflare.com/examples/Transcription%20in%20Video%20Calling%20App.png",
    description: "An Angular starter demonstrating how to assemble a custom RealtimeKit meeting UI.",
    blogUrl:"",
  },
  {
    name: "background-effects",
    platform: "web",
    id: "angular-examples/with-video-transformer",
    url: `https://${angularExamplesDomain}/with-video-transformer`,
    usecase: "all",
    preset: "",
    picture: "https://rtk-assets.realtime.cloudflare.com/examples/Video%20Calling%20App%20with%20AR%20Filters.png",
    description: "An Angular demo enabling background effects via a video transformer during calls.",
    githubUrl: "https://github.com/cloudflare/realtimekit-web-examples/tree/main/angular-examples/examples/with-video-transformer",
    blogUrl:"",
  },
  {
    name: "noise-cancellation",
    platform: "web",
    id: "angular-examples/with-noise-cancellation",
    url: `https://${angularExamplesDomain}/with-noise-cancellation`,
    usecase: "all",
    preset: "",
    picture: "https://rtk-assets.realtime.cloudflare.com/examples/Video%20Calling%20App%20-%20React.png",
    description: "The default meeting UI with noise cancellation enabled automatically after initialization, without delaying join.",
    githubUrl: "https://github.com/cloudflare/realtimekit-web-examples/tree/main/angular-examples/examples/with-noise-cancellation",
    blogUrl: "",
  },
  {
    name: "longpipe-media-effects",
    platform: "web",
    id: "angular-examples/longpipe-integration",
    url: `https://${angularExamplesDomain}/longpipe-integration`,
    usecase: "all",
    preset: "",
    picture: "/longpipe-media-effects.svg",
    githubUrl: "https://github.com/cloudflare/realtimekit-web-examples/tree/main/angular-examples/examples/longpipe-integration",
    description: "Virtual backgrounds, touch up, auto-frame, and noise removal in the default meeting UI, powered by the open source Longpipe SDK.",
    blogUrl: "",
    thirdParty: true,
  },
  {
    name: "manual-subscription",
    platform: "web",
    id: "angular-examples/manual-subscription",
    url: `https://${angularExamplesDomain}/manual-subscription`,
    usecase: "all",
    preset: "",
    picture: "https://rtk-assets.realtime.cloudflare.com/examples/Manual%20Subscription.png",
    githubUrl: "https://github.com/cloudflare/realtimekit-web-examples/tree/main/angular-examples/examples/manual-subscription",
    description: "Select which participants' audio, video, and screen-share streams to receive using manual subscriptions.",
    blogUrl: "",
  }
];

export default sampleFiles;
