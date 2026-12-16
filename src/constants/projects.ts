export const PROJECTS_TITLE = "Projects";

export const PROJECT_SCROLL_EDGE_TOLERANCE_PX = 2;
export const PROJECT_SCROLL_SETTLE_FRAMES = 5;
export const PROJECT_SCROLL_SETTLED_TOLERANCE_PX = 0.5;

export const PROJECTS_STRIP_PREVIOUS_LABEL = "Previous projects";
export const PROJECTS_STRIP_NEXT_LABEL = "Next projects";
export const PROJECT_CLOSE_LABEL = "Close project";
export const PROJECT_PREVIOUS_LABEL = "Previous project";
export const PROJECT_NEXT_LABEL = "Next project";
export const PROJECT_READ_MORE_LABEL = "Read more";
export const PROJECT_SHOW_LESS_LABEL = "Show less";
export const PROJECT_PHOTO_EXPAND_LABEL = "View photo full size";
export const PROJECT_PHOTO_CLOSE_LABEL = "Close photo";
export const PROJECT_PHOTO_PREVIOUS_LABEL = "Previous photo";
export const PROJECT_PHOTO_NEXT_LABEL = "Next photo";
export const PROJECT_PHOTO_SETTLE_MS = 100;
export const PROJECT_PHOTO_PULL_CLOSE_PX = 100;
export const PROJECT_PHOTO_PULL_CLOSE_VELOCITY = 500;
export const PROJECT_PHOTO_PULL_FADE_PX = 400;
export const PROJECT_PHOTO_PULL_FADED_OPACITY = 0.3;
export const PROJECT_DIALOG_TITLE_ID = "project-dialog-title";
export const PROJECTS_NEW_TAB_HINT_ID = "projects-new-tab-hint";
export const PROJECTS_NEW_TAB_HINT = "Opens in a new tab";

export const PROJECT_LINK_LABELS = {
	live: "Live site",
	code: "Source code",
	figma: "Design file",
} as const;

export const PROJECT_ZOOM_TRANSITION = {
	duration: 0.6,
	ease: [0.22, 1, 0.36, 1],
} as const;

export const PROJECT_BACKDROP_FADE = { duration: 0.3 } as const;
export const PROJECT_CONTROLS_FADE_IN = { duration: 0.2, delay: 0.3 } as const;
export const PROJECT_CARD_HANDOVER_DURATION = 0.15;
export const PROJECT_CARD_HANDOVER_DELAY = PROJECT_ZOOM_TRANSITION.duration - PROJECT_CARD_HANDOVER_DURATION;
export const PROJECT_SCREEN_FADE = { duration: 0.2 } as const;
export const PROJECT_SCREEN_SLIDE = { duration: 0.3, ease: [0.22, 1, 0.36, 1] } as const;
export const PROJECT_SWIPE_OFFSET_THRESHOLD_PX = 80;
export const PROJECT_SWIPE_VELOCITY_THRESHOLD = 500;
export const PROJECT_SWIPE_EDGE_ELASTIC = 0.2;
export const PAGE_ZOOM_SCALE_TOLERANCE = 0.01;

export const PROJECT_POPUP_MAX_WIDTH_PX = 720;
export const PROJECT_POPUP_VIEWPORT_GUTTER_PX = 32;
export const PROJECT_POPUP_MEDIA_ASPECT_RATIO = 16 / 9;
export const PROJECT_POPUP_FIT_ATTEMPTS = 4;
export const PROJECT_POPUP_LAYOUT_PROPERTY = "--project-popup-layout";
export const PROJECT_POPUP_FULL_SCREEN_LAYOUT = "full-screen";

export const PROJECT_SLOT_ATTRIBUTE = "data-project-slot";
export const DIALOG_FOCUSABLE_SELECTOR = "a[href], button:not([disabled]), [tabindex]:not([tabindex='-1'])";
export const KEY_ESCAPE = "Escape";
export const KEY_TAB = "Tab";
export const KEY_ARROW_LEFT = "ArrowLeft";
export const KEY_ARROW_RIGHT = "ArrowRight";
