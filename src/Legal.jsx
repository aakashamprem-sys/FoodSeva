import { useState } from "react";
import { Icon } from "./icons.jsx";

// Plain-language starter text. Have it reviewed for your local laws before a public launch.
const TABS = {
  safety: {
    label: "Food safety",
    body: [
      ["Before you eat", "Check that the food looks, smells and tastes normal. If anything seems wrong, do not eat it. Cooked food that has been out for several hours, especially rice, meat, dairy and cut fruit, can make people ill."],
      ["If you are sharing", "Share only food that is fresh, was stored properly and is safe to eat. Use clean, covered containers. Say when it was cooked, and list common allergens such as nuts, milk, egg, gluten and seafood. Close the listing as soon as the food is gone or no longer safe."],
      ["Allergies and health", "Ask the poster about ingredients if you have allergies or a medical condition. Listings are written by individuals and are not checked by this service."],
      ["Meeting safely", "Prefer public, well-lit pickup points, especially after dark. Tell someone where you are going. You are never obliged to go through with a pickup if something feels wrong."],
      ["Report problems", "Use \"Report listing\" for spoiled food, wrong locations, spam or anything unsafe. Listings with several reports are hidden until a moderator reviews them."],
    ],
  },
  terms: {
    label: "Terms of use",
    body: [
      ["What this is", "A community noticeboard where people post surplus food and others nearby can find it. It is non-commercial. No payment is taken and food must be offered without charge."],
      ["No guarantees", "Listings are posted by individuals. We do not prepare, inspect, store or deliver any food, and we cannot guarantee that a listing is accurate, still available, or safe. You use the service and eat any food at your own risk."],
      ["Your responsibilities", "Post only food you believe is safe, with honest details and a correct location. Do not post anything illegal, misleading, abusive, or unrelated to food sharing. Do not sell food, advertise, or contact people for other purposes."],
      ["Moderation", "We may hide or remove listings and restrict accounts that break these terms or are reported repeatedly, without notice."],
      ["Limits on liability", "To the extent allowed by law, the people who run this service are not liable for illness, loss or disputes arising from food shared through it."],
      ["Changes", "These terms may change. Continued use means you accept the current version."],
    ],
  },
  privacy: {
    label: "Privacy",
    body: [
      ["What we store", "Your email address (for sign-in), and for each listing: the food details, the pickup location you choose, your name and phone number, and any photo you add. We also record your votes (confirm, collected, gone, report) so each can be used once."],
      ["Who sees what", "Anyone can see listing details, the pickup point and photo. Your name and phone number on a listing are shown only to signed-in users. Your email is not shown to other users."],
      ["Your location", "Your device location is used in your browser to find nearby listings. It is not saved to your account. Only an approximate area is sent when loading listings."],
      ["Keeping and deleting", "Listings stop showing when their pickup window ends. To delete your account or data, contact the operator of this service."],
      ["No selling or ads", "We do not sell your data and do not show advertising."],
    ],
  },
};

export default function Legal({ start = "safety", onClose }) {
  const [tab, setTab] = useState(start);
  const t = TABS[tab];
  return (
    <div className="overlay full">
      <div className="flow">
        <div className="flow-top">
          <button className="link" onClick={onClose}><Icon n="back" />Back</button>
          <b>Terms and safety</b>
          <span />
        </div>
        <div className="pills" style={{ margin: "14px 0 4px" }}>
          {Object.entries(TABS).map(([k, v]) => (
            <button key={k} className={tab === k ? "on" : ""} onClick={() => setTab(k)}>{v.label}</button>
          ))}
        </div>
        <div className="step legal">
          {t.body.map(([h, text]) => (
            <section key={h}>
              <h3>{h}</h3>
              <p>{text}</p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
