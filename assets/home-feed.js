import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

/* =========================================================
   VISTAS ACM — homepage previews
   Fills the Events, Projects and Gallery sections on the home page
   (<div data-grid="events|projects|gallery" data-limit="n">) with the
   same published records and card markup used on the inner pages.
   If a feed is empty or unavailable, a compact message is shown
   instead of leaving a blank section.
========================================================= */

const grids = [...document.querySelectorAll("[data-grid]")];

if (grids.length) {
  const safeURL = (value) => {
    if (!value) return "";
    try {
      const url = new URL(value, window.location.origin);
      return ["https:", "http:"].includes(url.protocol) ? url.href : "";
    } catch {
      return "";
    }
  };

  const node = (tag, className, text) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  };

  const formatDate = (value) => {
    if (!value) return "Date to be announced";
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "Date to be announced";
    return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(date);
  };

  const isUpcoming = (event) => event.event_date && new Date(event.event_date).getTime() >= Date.now();

  const addImage = (container, url, alt) => {
    const safe = safeURL(url);
    if (!safe) return;
    const img = document.createElement("img");
    img.src = safe;
    img.alt = alt || "";
    img.loading = "lazy";
    img.decoding = "async";
    img.onerror = () => img.remove();
    container.append(img);
  };

  const emptyState = (kicker, title, text) => {
    const box = node("div", "feed-empty");
    box.append(node("span", "mono", kicker), node("h3", "", title), node("p", "", text));
    return box;
  };

  /* ---------- card builders (match the inner pages) ---------- */

  const eventCard = (event, index) => {
    const card = node("article", "event-card rv");
    const media = node("div", "event-card-media");
    addImage(media, event.image_url, event.title ? `${event.title}` : "");
    media.append(node("span", "event-card-number", String(index + 1).padStart(2, "0")));

    const body = node("div", "event-card-body");
    const footer = node("div", "event-card-footer");
    footer.append(
      node("span", "event-card-venue", event.venue || "VISTAS ACM"),
      node("span", "event-card-status", isUpcoming(event) ? "UPCOMING" : "COMPLETED")
    );
    body.append(
      node("span", "mono event-card-date", formatDate(event.event_date)),
      node("h3", "", event.title || "VISTAS ACM Event"),
      node("p", "event-card-description", event.description || "More details will be shared soon."),
      footer
    );
    card.append(media, body);
    return card;
  };

  const projectCard = (project, index) => {
    const card = node("article", "project-showcase-card rv");
    const visual = node("div", "project-card-visual");
    addImage(visual, project.image_url, project.title || "");
    visual.append(node("span", "project-card-index", String(index + 1).padStart(2, "0")));

    const body = node("div", "project-card-body");
    const footer = node("div", "project-card-footer");
    footer.append(node("span", "project-card-label mono", "VISTAS ACM"));
    const url = safeURL(project.project_url);
    if (url) {
      const link = node("a", "project-card-link", "View project");
      link.href = url;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.setAttribute("aria-label", `View ${project.title || "project"}`);
      footer.append(link);
    }
    body.append(
      node("span", "project-card-category mono", project.category || "PROJECT"),
      node("h3", "", project.title || "Untitled project"),
      node("p", "project-card-description", project.description || "More details will be shared soon."),
      footer
    );
    card.append(visual, body);
    return card;
  };

  const galleryThumb = (item) => {
    const link = node("a", "gallery-thumb rv");
    link.href = "gallery.html";
    link.dataset.p = "gallery";
    link.setAttribute("aria-label", `Open gallery: ${item.title || item.event_name || "VISTAS ACM"}`);
    addImage(link, item.media_url, item.title || item.event_name || "VISTAS ACM gallery photograph");
    link.append(node("span", "gallery-thumb-label mono", item.event_name || "VISTAS ACM"));
    return link;
  };

  /* ---------- feed definitions ---------- */

  const feeds = {
    events: {
      query: (db) => db.from("events")
        .select("title, description, event_date, venue, image_url, status")
        .eq("status", "published")
        .order("event_date", { ascending: true, nullsFirst: false }),
      pick: (rows, limit) => {
        const upcoming = rows.filter(isUpcoming);
        const past = rows.filter((row) => !isUpcoming(row))
          .sort((a, b) => new Date(b.event_date || 0) - new Date(a.event_date || 0));
        return [...upcoming, ...past].slice(0, limit);
      },
      render: (rows) => rows.map(eventCard),
      empty: () => emptyState("Events", "No events published yet.", "Workshops, talks and sessions will be listed here once they are announced."),
      failed: () => emptyState("Events", "Events are unavailable right now.", "Please visit the events page or try again shortly.")
    },
    projects: {
      query: (db) => db.from("projects")
        .select("title, description, category, image_url, project_url, status")
        .eq("status", "published"),
      pick: (rows, limit) => rows.slice(0, limit),
      render: (rows) => rows.map(projectCard),
      empty: () => emptyState("Projects", "No projects published yet.", "Member projects will be featured here as they are added."),
      failed: () => emptyState("Projects", "Projects are unavailable right now.", "Please visit the projects page or try again shortly.")
    },
    gallery: {
      query: (db) => db.from("gallery")
        .select("title, media_url, media_type, event_name, display_order, status")
        .eq("status", "published")
        .eq("media_type", "image")
        .order("display_order", { ascending: true }),
      pick: (rows, limit) => rows.filter((row) => safeURL(row.media_url)).slice(0, limit),
      render: (rows) => rows.map(galleryThumb),
      empty: () => emptyState("Gallery", "The archive is empty for now.", "Photographs from chapter events will appear here."),
      failed: () => emptyState("Gallery", "The gallery is unavailable right now.", "Please visit the gallery page or try again shortly.")
    }
  };

  const paint = (grid, children) => {
    grid.replaceChildren(...children);
    grid.setAttribute("aria-busy", "false");
  };

  const init = async () => {
    grids.forEach((grid) => {
      grid.setAttribute("aria-busy", "true");
      grid.append(node("div", "feed-loading", "Loading…"));
    });

    let db = null;
    try {
      const response = await fetch("/api/config", { cache: "no-store" });
      if (!response.ok) throw new Error("Could not load website configuration.");
      const config = await response.json();
      if (!config.supabaseUrl || !config.supabaseKey) throw new Error("Supabase configuration is incomplete.");
      db = createClient(config.supabaseUrl, config.supabaseKey);
    } catch (error) {
      console.warn("[Home feed]", error.message);
    }

    await Promise.all(grids.map(async (grid) => {
      const feed = feeds[grid.dataset.grid];
      if (!feed) return;
      if (!db) return paint(grid, [feed.failed()]);

      try {
        const { data, error } = await feed.query(db);
        if (error) throw error;
        const limit = Number(grid.dataset.limit) || 3;
        const rows = feed.pick(data || [], limit);
        paint(grid, rows.length ? feed.render(rows) : [feed.empty()]);
      } catch (error) {
        console.warn(`[Home feed: ${grid.dataset.grid}]`, error.message || error);
        paint(grid, [feed.failed()]);
      }
    }));

    if (window.ScrollTrigger) window.ScrollTrigger.refresh();
  };

  init();
}
