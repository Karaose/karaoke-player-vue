import type { RouteRecordRaw } from "vue-router";

const routes: RouteRecordRaw[] = [
  {
    path: "/",
    component: () => import("pages/HomePage.vue"),
  },

  {
    path: "/settings",
    redirect: { path: "/", query: { settings: "open" } },
  },

  {
    path: "/player",
    component: () => import("pages/PlayerPage.vue"),
  },

  {
    path: "/online-karaoke",
    component: () => import("pages/OnlineKaraokePage.vue"),
  },

  {
    path: "/get-more-songs",
    component: () => import("pages/GetMoreSongsPage.vue"),
  },

  {
    path: "/pitch-detector",
    component: () => import("pages/PitchDetectorPage.vue"),
  },

  // Always leave this as last one,
  // but you can also remove it
  {
    path: "/:catchAll(.*)*",
    component: () => import("pages/ErrorNotFound.vue"),
  },
];

export default routes;
