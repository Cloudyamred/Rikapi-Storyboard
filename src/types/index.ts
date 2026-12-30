export type DrawingTool =
  | 'pen'
  | 'highlighter'
  | 'arrow'
  | 'line'
  | 'rect'
  | 'circle'
  | 'text'
  | 'eraser';

export type EraserMode = 'brush' | 'object';

export interface Point {
  x: number;
  y: number;
  pressure?: number;
}

export interface DrawingStroke {
  id: string;
  tool: DrawingTool;
  points: Point[];
  color: string;
  width: number;
  opacity: number;
  text?: string;
  fontSize?: number;
  filled?: boolean;
  pressureEnabled?: boolean;
}

export interface VideoInfo {
  id: string;
  title: string;
  channelTitle: string;
  thumbnail: string;
  duration?: string;
  description?: string;
  aspectRatio?: number; // default 16/9
  views?: string;
  publishedAt?: string;
}

export interface Layer {
  id: string;
  name: string;
  visible: boolean;
  locked: boolean;    // locked layers cannot be drawn on
  opacity: number;    // 0–1
  order: number;      // render order; 0 = bottom, higher = on top
}

export interface CanvasFrame {
  id: string;
  name: string;
  label?: string;
  timestamp: number;
  formattedTime: string;
  timecode?: string;
  strokes: { [layerId: string]: DrawingStroke[] };
  previewUrl?: string;
  createdAt: number;
  locked?: boolean;
}

export type KeyframeSketch = CanvasFrame;

export interface YouTubeChannelInfo {
  id: string;
  title: string;
  customUrl?: string;
  description?: string;
  thumbnail: string;
  subscriberCount?: string;
  videoCount?: string;
  viewCount?: string;
  country?: string;
}

export interface YouTubeSubscription {
  id: string;
  title: string;
  channelId: string;
  thumbnail: string;
}

export interface PremiumDiagnosticResult {
  hasActiveGoogleSession: boolean;
  userEmail: string;
  detectedAccountType: 'Google Account (Standard/Consumer)' | 'Google Workspace' | 'YouTube Creator';
  isYouTubePartnerOrMonetized: boolean;
  hasYouTubeMemberships: boolean;
  subscriptionCount: number;
  premiumStatusAssessment: 'PREMIUM_LIKELY_ACTIVE' | 'STANDARD_FREE' | 'NOT_DETERMINED' | 'CHECKING';
  confidenceScore: number; // 0 - 100
  notes: string[];
  featuresAvailable: {
    adFreePlayback: boolean;
    backgroundAudio: boolean;
    highBitrate1080p: boolean;
    offlineDownloads: boolean;
  };
}

export type VideoMetadata = VideoInfo;

export interface ReferenceImage {
  id: string;
  name: string;
  url: string;
  active: boolean;    // whether it is currently selected/active on canvas for transformation
  visible: boolean;   // visibility toggle
  opacity: number;    // 0 to 1 (default ~0.65 for tracing)
  x: number;          // position on stage (px)
  y: number;          // position on stage (px)
  width: number;      // width in px
  height: number;     // height in px
  rotation?: number;  // rotation angle in degrees (0 to 360)
  locked: boolean;    // if locked, drawing passes through for tracing!
  order: number;      // order in list (0 to 19)
}

export interface StoryboardProject {
  version: '1.0';
  appName: 'Rikapi Storyboard';
  createdAt: string;   // ISO 8601
  updatedAt: string;   // ISO 8601
  projectName: string; // user-defined filename (without extension)
  video: VideoMetadata | null;
  keyframes: CanvasFrame[];
  layers: Layer[];
  activeLayerId: string;
  referenceImages?: ReferenceImage[];
}
