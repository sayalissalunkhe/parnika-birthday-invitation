import { timingSafeEqual } from "node:crypto";

const FORM_NAME = "parnika-rsvp";
const API_BASE = "https://api.netlify.com/api/v1";

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store, max-age=0",
      "X-Content-Type-Options": "nosniff"
    }
  });
}

function passwordMatches(provided, expected) {
  if (!provided || !expected) return false;
  const providedBuffer = Buffer.from(provided);
  const expectedBuffer = Buffer.from(expected);
  return providedBuffer.length === expectedBuffer.length && timingSafeEqual(providedBuffer, expectedBuffer);
}

async function netlifyApi(path, token) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/json"
    }
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    console.error("Netlify API request failed", response.status, detail.slice(0, 400));
    throw new Error(`Netlify API returned ${response.status}`);
  }
  return response.json();
}

async function getSubmissions() {
  const token = process.env.NETLIFY_API_TOKEN;
  const siteId = process.env.SITE_ID || process.env.NETLIFY_SITE_ID;
  if (!token || !siteId) {
    throw new Error("Server setup incomplete: add NETLIFY_API_TOKEN. Netlify should provide SITE_ID automatically.");
  }

  const forms = await netlifyApi(`/sites/${encodeURIComponent(siteId)}/forms`, token);
  const form = Array.isArray(forms)
    ? forms.find((item) => String(item.name || "").toLowerCase() === FORM_NAME)
    : null;

  if (!form?.id) {
    throw new Error("Netlify has not detected the parnika-rsvp form yet. Enable form detection and redeploy the site.");
  }

  const all = [];
  const pageSize = 100;
  for (let page = 1; page <= 20; page += 1) {
    const batch = await netlifyApi(
      `/forms/${encodeURIComponent(form.id)}/submissions?page=${page}&per_page=${pageSize}`,
      token
    );
    if (!Array.isArray(batch)) throw new Error("Unexpected response from the Netlify Forms API.");
    all.push(...batch);
    if (batch.length < pageSize) break;
  }

  return all.map((submission) => {
    const fields = submission.data && typeof submission.data === "object" ? submission.data : {};
    const name = String(fields.guestName || fields.name || submission.name || "Guest").slice(0, 120);
    const statusRaw = String(fields.guestStatus || fields.attendance || fields.status || "Wishes");
    const status = statusRaw.toLowerCase().includes("attend") ? "Attending" : "Wishes";
    const countRaw = Number.parseInt(fields.guestCount || fields.count || "0", 10);
    const count = status === "Attending" ? Math.max(1, Math.min(15, Number.isFinite(countRaw) ? countRaw : 1)) : 0;
    const wish = String(fields.guestWish || fields.wish || "").slice(0, 1000);
    const time = String(submission.created_at || submission.createdAt || "");
    return { id: String(submission.id || ""), name, status, count, wish, time };
  }).sort((a, b) => String(b.time).localeCompare(String(a.time)));
}

export default async (request) => {
  if (request.method !== "GET") {
    return json({ error: "Method not allowed." }, 405);
  }

  try {
    const submissions = await getSubmissions();
    const url = new URL(request.url);

    // Public wall is intentionally limited to guest display names and blessings only.
    if (url.searchParams.get("view") === "wall") {
      const blessings = submissions
        .filter((entry) => entry.wish.trim().length > 0)
        .slice(0, 100)
        .map(({ name, wish, time }) => ({ name, wish, time }));
      return json({ blessings });
    }

    const providedPassword = (request.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
    const expectedPassword = process.env.RSVP_DASHBOARD_PASSWORD;
    if (!passwordMatches(providedPassword, expectedPassword)) {
      return json({ error: "Incorrect host password." }, 401);
    }

    return json({ submissions });
  } catch (error) {
    console.error("RSVP function error:", error);
    return json({ error: error.message || "Could not load RSVP data." }, 500);
  }
};
