/* =====================================================================
   SITE CONFIG
   ---------------------------------------------------------------------
   LINKEDIN_URL : Qaseem's LinkedIn profile (set).
   DEMO_URLS    : Public links for the live demos.
                  Streamlit Community Cloud hosts the report, dashboard,
                  and assistant demos. The Website to App demo is a
                  static page on this site (relative URL).
                  While a value is "#", its "Launch demo" button shows
                  "Demo link coming soon" and does not jump to the top.
   ===================================================================== */

const LINKEDIN_URL = "https://www.linkedin.com/in/qaseem-wajd-2083a9164";

const DEMO_URLS = {
  nlp: "https://lucidpath-demos.streamlit.app/report-automation",      // AI Report Automation (NLP)
  ml: "https://lucidpath-demos.streamlit.app/predictive-ml",           // Predictive ML & KPI Dashboard
  chatbot: "https://lucidpath-demos.streamlit.app/private-assistant",  // Private AI Assistant (sandboxed LLM chatbot)
  app: "demos/website-to-app/index.html",                              // Website to App (static demo on this site)
};

const DEMO_REPO_URL = "https://github.com/qwajd-data/ai-insights-demo";

window.SITE_CONFIG = { LINKEDIN_URL, DEMO_URLS, DEMO_REPO_URL };
