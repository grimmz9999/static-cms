(function () {
  const content = window.CMS_CONTENT;
  if (!content || !content.site) {
    console.error("CMS content is missing. Run node tools/build-content.mjs before deploying.");
    return;
  }

  const esc = (value) => String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;");
  const safeUrl = (value) => /^(https?:\/\/|mailto:|#|\/)/i.test(String(value || "")) ? String(value) : "#";
  const externalAttrs = (value) => /^https?:\/\//i.test(String(value || "")) ? ' target="_blank" rel="noreferrer"' : "";
  const markdown = (value) => {
    let html = esc(value);
    html = html.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    html = html.replace(/\*(.+?)\*/g, "<em>$1</em>");
    return html.replace(/\[([^\]]+)\]\(([^\s)]+)\)/g, (_match, label, href) => `<a href="${esc(safeUrl(href))}"${externalAttrs(href)}>${label}</a>`);
  };
  const paragraphs = (items) => (items || []).map((item) => `<p>${markdown(item)}</p>`).join("");
  const setText = (selector, value) => { const element = document.querySelector(selector); if (element) element.textContent = value || ""; };
  const setHtml = (selector, value) => { const element = document.querySelector(selector); if (element) element.innerHTML = value; };
  const setAttr = (selector, attribute, value) => { const element = document.querySelector(selector); if (element && value) element.setAttribute(attribute, value); };

  const { site, research, team, publications, news } = content;
  const bio = content.bio || site.bio || {};
  const teaching = content.teaching || site.teaching || {};
  const contact = content.contact || site.contact || {};
  document.title = site.metadata?.title || document.title;
  setAttr('meta[name="description"]', "content", site.metadata?.description);
  setAttr("[data-cms-brand-logo]", "src", site.brand?.logo); setText("[data-cms-brand-name]", site.brand?.name); setText("[data-cms-brand-subtitle]", site.brand?.subtitle);
  setHtml("[data-cms-nav]", (site.navigation || []).map((item) => `<a href="${esc(safeUrl(item.href))}">${esc(item.label)}</a>`).join(""));
  setText("[data-cms-hero-title]", site.hero?.title); setText("[data-cms-hero-text]", site.hero?.text);
  setHtml("[data-cms-hero-actions]", (site.hero?.actions || []).map((item) => `<a class="button ${esc(item.style || "secondary")}" href="${esc(safeUrl(item.href))}">${esc(item.label)}</a>`).join("") + '<button class="button primary hero-learn-more" type="button" aria-expanded="false" aria-controls="hero-overview" data-hero-overview-toggle="legacy-overview">Learn more</button>');
  setText("[data-cms-bio-heading]", bio?.heading); setAttr("[data-cms-bio-image]", "src", bio?.portrait); setAttr("[data-cms-bio-image]", "alt", bio?.portraitAlt);
  setHtml("[data-cms-bio-paragraphs]", paragraphs(bio?.paragraphs));
  setHtml("[data-cms-bio-profiles]", (bio?.profiles || []).map((item) => `<a href="${esc(safeUrl(item.href))}"${externalAttrs(item.href)}><span>${esc(item.label)}</span></a>`).join(""));
  setText("[data-cms-education-heading]", bio?.educationHeading); setHtml("[data-cms-education]", (bio?.education || []).map((item) => `<span><strong>${esc(item.period)}</strong>${esc(item.detail)}</span>`).join(""));
  setText("[data-cms-research-heading]", site.researchHeading?.title); setText("[data-cms-team-heading]", site.teamHeading);
  const groups = [{ id: "current", label: "Current Members", open: true }, { id: "alumni", label: "Alumni", open: true }];
  setHtml("[data-cms-team]", groups.map((group) => {
    const members = team.filter((item) => item.group === group.id);
    const rows = members.length ? members.map((member) => `<article class="team-member-card"><figure class="team-member-photo"><img src="${esc(member.photo)}" alt="${esc(member.photoAlt || member.name)}"></figure><div class="team-member-copy">${member.role ? `<p class="team-member-role">${esc(member.role)}</p>` : ""}<h3>${esc(member.name)}</h3>${(member.bullets || []).length ? `<ul class="team-member-bullets">${member.bullets.map((item) => `<li>${markdown(item)}</li>`).join("")}</ul>` : member.bio ? `<p class="team-member-bio">${markdown(member.bio)}</p>` : ""}<div class="profile-links team-member-links">${(member.links || []).map((link) => `<a href="${esc(safeUrl(link.href))}"${externalAttrs(link.href)}><span>${esc(link.label)}</span></a>`).join("")}</div>${!(member.bullets || []).length && (member.topics || []).length ? `<div class="team-topic-row"><span class="team-topic-label">Topic:</span><div class="team-topic-list">${member.topics.map((topic) => `<span>${esc(topic)}</span>`).join("")}</div></div>` : ""}</div></article>`).join("") : '<p class="team-empty-state">No members listed yet.</p>';
    return `<details class="team-group"${group.open ? " open" : ""}><summary class="team-group-toggle"><span>${group.label}</span><span aria-hidden="true"></span></summary>${rows}</details>`;
  }).join(""));
  
  setText("[data-cms-teaching-heading]", teaching.heading || "Teaching");
  const teachingCourses = Array.isArray(teaching.courses) && teaching.courses.length ? teaching.courses : (teaching.title ? [teaching] : []);
  const teachingZoom = (image) => `<button class="teaching-zoom" type="button" data-site-zoom-src="${esc(image.src)}" data-site-zoom-alt="${esc(image.caption || image.alt)}" aria-label="Zoom image: ${esc(image.alt)}"><img src="${esc(image.src)}" alt="${esc(image.alt)}" loading="lazy"></button><figcaption>${esc(image.caption || image.alt)}</figcaption>`;
  const teachingTabbed = teachingCourses.length > 1;
  const teachingTabs = teachingTabbed ? `<div class="publication-tabs teaching-tabs" role="tablist" aria-label="Courses" data-teaching-tabs>${teachingCourses.map((course, index) => `<button class="publication-tab${index === 0 ? " is-active" : ""}" type="button" role="tab" id="teaching-tab-${index}" aria-controls="teaching-course-${index}" aria-selected="${index === 0}" tabindex="${index === 0 ? 0 : -1}" data-teaching-tab="${index}">${esc(course.tabLabel || course.title)}</button>`).join("")}<span class="publication-tab-underline" data-teaching-underline aria-hidden="true"></span></div>` : "";
  setHtml("[data-cms-teaching-courses]", teachingTabs + teachingCourses.map((course, index) => {
    const meta = (course.meta || []).length ? `<div class="teaching-meta" aria-label="Course details">${course.meta.map((item) => `<span>${esc(item)}</span>`).join("")}</div>` : "";
    const feature = course.feature?.src ? `<figure class="teaching-feature">${teachingZoom(course.feature)}</figure>` : "";
    const gallery = (course.gallery || []).filter((item) => item?.src);
    const carousel = gallery.length ? `<div class="teaching-carousel" data-teaching-carousel><button class="teaching-carousel-button previous" type="button" data-teaching-carousel-prev aria-label="Show previous images for ${esc(course.title)}">&lsaquo;</button><div class="teaching-gallery" aria-label="${esc(course.title)} visual topics" data-teaching-gallery>${gallery.map((item) => `<figure>${teachingZoom(item)}</figure>`).join("")}</div><button class="teaching-carousel-button next" type="button" data-teaching-carousel-next aria-label="Show next images for ${esc(course.title)}">&rsaquo;</button></div>` : "";
    const panelAttrs = teachingTabbed ? ` id="teaching-course-${index}" role="tabpanel" aria-labelledby="teaching-tab-${index}" data-teaching-panel="${index}"${index === 0 ? "" : " hidden"}` : "";
    return `<article class="teaching-course"${panelAttrs}><div class="teaching-layout${feature ? "" : " is-text-only"}"><div class="teaching-copy"><h3 class="teaching-course-title">${esc(course.title)}</h3>${meta}${String(course.description || "").split(/\n\s*\n/).map((text) => text.trim()).filter(Boolean).map((text) => `<p class="teaching-description">${esc(text)}</p>`).join("")}</div>${feature}</div>${carousel}</article>`;
  }).join(""));
  
  setText("[data-cms-contact-title]", contact.title); setText("[data-cms-contact-description]", contact.description); setText("[data-cms-contact-profile]", contact.profileLabel); setAttr("[data-cms-contact-profile]", "href", contact.profileHref); setText("[data-cms-position-label]", contact.positionLabel);
  const recruiting = contact.recruiting !== false;
  const guidanceDetails = document.querySelector("[data-cms-guidance-label]")?.closest("details");
  if (recruiting) {
    setText("[data-cms-position-title]", contact.positionTitle); setText("[data-cms-position-summary]", contact.positionSummary);
    setText("[data-cms-guidance-label]", contact.guidanceLabel); setText("[data-cms-guidance-title]", contact.guidanceTitle); setHtml("[data-cms-guidance-body]", paragraphs(contact.guidance));
  } else {
    setText("[data-cms-position-title]", contact.notRecruitingTitle); setText("[data-cms-position-summary]", contact.notRecruitingSummary);
    if (guidanceDetails) guidanceDetails.style.display = "none";
  }
  setText("[data-cms-footer-name]", site.footer?.name); setHtml("[data-cms-footer-links]", (site.footer?.links || []).map((item) => `<a href="${esc(safeUrl(item.href))}"${externalAttrs(item.href)}>${esc(item.label)}</a>`).join(""));
  window.RESEARCH_CONTENT = research || []; window.HIDDEN_DRAWERS = content.hiddenDrawers || []; window.RESEARCH_INTRO = site.researchIntro || {}; window.PUBLICATION_VIEWS = publications || {}; window.NEWS_CONTENT = news || []; window.cmsContentReady = Promise.resolve(content);
}());
