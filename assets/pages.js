/* AbsloCV home previews, template gallery + checker page logic. */
(function () {
  "use strict";
  const C = window.AbsloCV;
  const esc = C.esc;
  const sample = C.sampleCV();

  function sampleFor(t) {
    const s = JSON.parse(JSON.stringify(sample));
    s.template = t.id; s.accent = t.accent; s.accentDark = t.dark;
    const CAREERS = {
      "ats-essential":["James Wilson","Operations Manager"],"classic-chron":["Margaret Chen","Finance Manager"],
      "ats-modern":["Liam O'Connor","Business Analyst"],"hybrid":["Priya Nair","Project Coordinator"],
      "skills-focus":["Olivia Bennett","Digital Marketing Specialist"],"compact":["James Wilson","Software Developer"],
      minimal:["Isabella Rossi","UX/UI Designer"],editorial:["Benjamin Harris","Business Analyst"],mono:["Alexander Reed","Mechanical Engineer"],
      modern:["Mia Davis","Product Designer"],"modern-split":["Ethan Clark","Project Manager"],
      "elegant-sidebar":["Ava Johnson","HR Specialist"],executive:["William Thompson","Chief Executive Officer"],
      leader:["David Miller","Senior Manager"],board:["Christopher Davis","Board Director"],
      consulting:["Daniel Thomas","Consultant"],finance:["Richard Evans","Finance Manager"],
      classic:["Sarah Wilson","Corporate Manager"],it:["Matthew Lee","Software Engineer"],
      data:["Grace Kim","Data Scientist"],cyber:["Kevin Parker","Cybersecurity Specialist"],
      product:["Jessica Taylor","Product Manager"],itsystems:["Thomas Green","IT Systems Administrator"],
      devops:["Ryan Adams","DevOps Engineer"],sales:["Sophie Moore","Marketing Manager"],
      "sales-pro":["Lucas Martin","Sales Executive"],operations:["Emily Clark","Operations Manager"],
      hr:["Daniel Evans","HR Manager"],designer:["Zoe Anderson","UX/UI Designer"],
      graphic:["Nathan Lewis","Graphic Designer"],medical:["Dr. Laura White","Healthcare Professional"],
      engineering:["Robert Martin","Civil Engineer"],education:["Anna Taylor","Education Specialist"],
      legal:["Patrick Harris","Legal Advisor"],teacher:["Dr. Sarah Davis","Research Scientist"],
      fresh:["James Wilson","Graduate Engineer"],us:["Michael Johnson","Sales Consultant"],
      uk:["Emily Brown","Career Profile"],europass:["Pierre Dubois","Ingenieur Logiciel"],
      gulf:["Ahmed Al Mansoori","Operations Manager"]};
    const car = CAREERS[t.id];
    if (car) { s.personal.name = car[0]; s.personal.title = car[1];
      s.personal.email = car[0].toLowerCase().replace(/[^a-z ]/g,"").replace(/\s+/g,".") + "@example.com"; }
    /* Full detailed sample per template: realistic career content so every
       gallery preview reads like a real, finished CV (fictional people). */
    const DETAILS = {
    "ats-essential": ["Chicago","United States","+1 312 555 0148","Operations manager with 9 years running distribution, inventory and vendor programmes for multi-site retail groups. Known for cutting fulfilment errors, tightening stock accuracy and building calm, accountable warehouse teams.",
      [["Operations Manager","Northgate Distribution","Mar 2021","Present",["Run daily operations for a 120,000 sq ft distribution centre serving 46 stores","Cut order errors 38% by introducing barcode pick checks and shift huddles","Manage a team of 28 across receiving, picking and dispatch"]],
       ["Warehouse Supervisor","Lakefront Logistics","Jun 2018","Feb 2021",["Supervised inbound scheduling for 60+ supplier deliveries a week","Raised on-time dispatch from 91% to 98.4% in eighteen months","Trained new starters on safety, scanning and stock rotation"]],
       ["Inventory Coordinator","RetailWorks Group","Jan 2016","May 2018",["Reconciled cycle counts across three warehouses with 99.2% accuracy","Built Excel trackers that replaced paper stock sheets"]]],
      ["BS Supply Chain Management","University of Illinois Chicago","Operations","3.6 GPA","2012","2016"],
      ["Operations Management","Inventory Control","Vendor Management","WMS Systems","Team Leadership","Process Improvement","Budget Tracking","Health & Safety"],
      [["Certified Supply Chain Professional","ASCM","2022"],["Lean Six Sigma Green Belt","ASQ","2020"]],
      [["English","Native"],["Spanish","Conversational"]],
      ["Warehouse Layout Redesign","Replanned pick zones and slotting, lifting picks per hour by 22% without extra headcount."]],
    "classic-chron": ["Boston","United States","+1 617 555 0119","Finance manager with 12 years across corporate accounting, month-end close and audit preparation. Trusted for clean reconciliations, disciplined controls and clear reporting to senior leadership.",
      [["Finance Manager","Harborview Manufacturing","Apr 2020","Present",["Own month-end close for a $140m revenue business unit, closing in 4 days","Lead a team of five accountants across AP, AR and general ledger","Cut audit adjustments to zero for three consecutive years"]],
       ["Senior Accountant","Charles River Foods","Sep 2016","Mar 2020",["Prepared monthly P&L, balance sheet and cash-flow packs for directors","Automated bank reconciliations, saving two days every close"]],
       ["Staff Accountant","Beacon Retail Group","Jul 2013","Aug 2016",["Posted journals, reconciled 14 store accounts and supported year-end audit","Maintained fixed-asset register for 900+ assets"]]],
      ["BS Accounting","Boston University","Accounting","Magna Cum Laude","2009","2013"],
      ["Financial Reporting","Month-End Close","Reconciliations","Budgeting","SAP","Excel Modelling","Internal Controls","Audit Support"],
      [["Certified Public Accountant","Massachusetts Board","2016"],["Certified Management Accountant","IMA","2019"]],
      [["English","Native"],["Mandarin","Conversational"]],
      ["Close Calendar Overhaul","Rebuilt the close checklist with owners and deadlines, shortening close from 8 to 4 days."]],
    "ats-modern": ["Austin","United States","+1 512 555 0173","Business analyst with 7 years turning messy operational data into decisions for product, sales and support teams. Strong in SQL, stakeholder workshops and writing requirements engineers actually enjoy building from.",
      [["Senior Business Analyst","CloudNine Software","Jan 2022","Present",["Lead discovery for billing and onboarding features used by 40,000 accounts","Wrote requirements that cut rework tickets by 31% quarter over quarter","Run weekly KPI reviews with product and revenue leadership"]],
       ["Business Analyst","Texan Health Systems","May 2019","Dec 2021",["Mapped patient intake workflows across 9 clinics and removed duplicate steps","Built dashboards tracking wait times, no-shows and referral leakage"]],
       ["Junior Analyst","Lone Star Insurance","Aug 2017","Apr 2019",["Cleaned claims data and produced monthly loss-ratio reporting","Documented 120+ business rules for a policy system migration"]]],
      ["BBA Management Information Systems","University of Texas at Austin","Information Systems","3.7 GPA","2013","2017"],
      ["SQL","Requirements Gathering","Process Mapping","Tableau","Jira","Stakeholder Management","Data Analysis","User Stories"],
      [["CBAP Business Analysis","IIBA","2023"],["Google Data Analytics Certificate","Google","2021"]],
      [["English","Native"],["Hindi","Professional"]],
      ["Onboarding Funnel Study","Analysed drop-off across signup steps and lifted activation by 14 points."]],
    "hybrid": ["Bangalore","India","+91 98200 55541","Project coordinator with 6 years delivering software rollouts, vendor onboarding and cross-functional launches across India and the Gulf. Calm under deadline pressure, obsessive about clear status reporting.",
      [["Project Coordinator","FinEdge Technologies","Feb 2022","Present",["Coordinate 4 concurrent client rollouts with 30+ stakeholders","Keep RAID logs, sprint boards and steering packs current every week","Delivered a payments migration two weeks ahead of plan"]],
       ["Associate Project Manager","HealthBridge India","Jul 2019","Jan 2022",["Ran UAT cycles for a hospital management system in 6 facilities","Cut defect turnaround from 9 days to 3 with daily triage"]],
       ["Operations Executive","LogiServe","Jun 2017","Jun 2019",["Tracked 200+ monthly shipments and resolved escalations same-day","Standardised vendor scorecards across three regions"]]],
      ["B.Tech Computer Science","VTU Bangalore","Computer Science","8.4 CGPA","2013","2017"],
      ["Project Planning","Agile Delivery","Stakeholder Updates","Risk Tracking","Jira & Confluence","Vendor Management","UAT Coordination","MS Project"],
      [["CAPM Project Management","PMI","2021"],["Scrum Fundamentals Certified","SCRUMstudy","2020"]],
      [["English","Professional"],["Hindi","Native"],["Kannada","Conversational"]],
      ["Client Onboarding Playbook","Wrote the 40-page rollout playbook now used for every new enterprise client."]],
    "skills-focus": ["London","United Kingdom","+44 20 7946 0321","Digital marketing specialist with 8 years across paid media, SEO and lifecycle email for retail and SaaS brands. Data-first, creative-aware, and happiest when a test beats the control.",
      [["Digital Marketing Specialist","BrightCart Retail","May 2021","Present",["Manage £85k monthly paid budget across Google, Meta and TikTok","Grew organic sessions 64% in a year through content clusters","Lifted email revenue share from 18% to 27% of total sales"]],
       ["Performance Marketer","AppLaunch Studio","Mar 2018","Apr 2021",["Ran acquisition for 12 mobile apps, halving average cost per install","Built reporting dashboards clients checked daily"]],
       ["Marketing Executive","Thames Publishing","Sep 2016","Feb 2018",["Wrote SEO articles and newsletters for a 60,000-subscriber list","Coordinated seasonal campaigns with design and editorial teams"]]],
      ["BA Marketing","University of Westminster","Marketing","First Class Honours","2013","2016"],
      ["Paid Search","SEO","Social Advertising","Email Lifecycle","Google Analytics","A/B Testing","Content Strategy","CRO"],
      [["Google Ads Certification","Google","2025"],["Meta Certified Media Buyer","Meta","2024"]],
      [["English","Native"],["French","Conversational"]],
      ["Seasonal Campaign Engine","Built a reusable campaign calendar and asset kit that cut launch time by half."]],
    "compact": ["Seattle","United States","+1 206 555 0127","Software developer with 5 years building web applications in JavaScript and Python. Ships clean, tested code and communicates clearly with product and design partners.",
      [["Software Developer","Cascade Cloud","Jun 2022","Present",["Build React dashboards used by 25,000 operations users daily","Cut page load times 45% through code-splitting and caching","Mentor two junior developers through weekly pairing"]],
       ["Frontend Developer","Puget Retail Labs","Aug 2020","May 2022",["Shipped checkout redesign that lifted conversion 9%","Introduced component library adopted by three product teams"]],
       ["Junior Developer","Northwest Startups","Jan 2019","Jul 2020",["Fixed bugs and wrote tests across a Rails monolith","Automated weekly reporting, saving the team 6 hours"]]],
      ["BS Computer Science","University of Washington","Computer Science","3.5 GPA","2014","2018"],
      ["JavaScript","React","Python","Node.js","REST APIs","PostgreSQL","Git","Automated Testing"],
      [["AWS Certified Developer","Amazon","2023"],["Meta Front-End Developer Certificate","Meta","2022"]],
      [["English","Native"],["Japanese","Conversational"]],
      ["Open-Source Form Library","Maintainer of a small validation library with 1,200 GitHub stars."]],
    minimal: ["Milan","Italy","+39 02 555 0146","UX/UI designer with 7 years crafting calm, precise interfaces for fintech and travel products. Believes whitespace is a feature and every pixel should earn its place.",
      [["Senior UX/UI Designer","Finova Bank","Mar 2021","Present",["Redesigned mobile banking flows used by 1.8m customers","Raised task success in usability tests from 72% to 93%","Own the design system: 140 components, tokens and guidelines"]],
       ["Product Designer","Viaggia Travel","Jun 2018","Feb 2021",["Designed booking flows across web and native apps in 5 languages","Cut checkout abandonment 17% with a simpler fare summary"]],
       ["Visual Designer","Studio Brera","Sep 2016","May 2018",["Delivered brand and web design for hospitality clients","Art-directed photo shoots and print collateral"]]],
      ["MA Communication Design","Politecnico di Milano","Design","110/110","2014","2016"],
      ["UX Research","UI Design","Design Systems","Figma","Prototyping","Accessibility","Interaction Design","Usability Testing"],
      [["NN/g UX Certification","Nielsen Norman Group","2022"],["Google UX Design Certificate","Google","2020"]],
      [["Italian","Native"],["English","Professional"]],
      ["Banking Design System","Built the token-based system now used by four product squads."]],
    editorial: ["New York","United States","+1 212 555 0164","Business analyst and former journalist with 10 years translating complex operations into clear strategy documents, board papers and measurable improvement plans.",
      [["Senior Business Analyst","Meridian Consulting","Oct 2020","Present",["Lead analysis workstreams for retail and media clients","Wrote board papers behind a $22m cost-reduction programme","Facilitate executive workshops on operating-model design"]],
       ["Business Analyst","Hudson Media Group","Apr 2017","Sep 2020",["Modelled subscription pricing across print and digital bundles","Cut reporting cycle from monthly to weekly with automated packs"]],
       ["Staff Writer","The City Ledger","Jun 2014","Mar 2017",["Covered business and technology beats for a metro daily","Built data-visualisation explainers read by 400,000 subscribers"]]],
      ["MA Journalism","Columbia University","Journalism","Honours","2012","2014"],
      ["Strategy Analysis","Board Reporting","Financial Modelling","Workshop Facilitation","SQL","Storytelling with Data","Process Design","Research"],
      [["CBAP Business Analysis","IIBA","2021"],["Tableau Desktop Specialist","Tableau","2019"]],
      [["English","Native"],["Spanish","Professional"]],
      ["Operating Model Review","Authored the 60-page review adopted by a national retailer in 2023."]],
    mono: ["Munich","Germany","+49 89 555 0128","Mechanical engineer with 11 years in precision manufacturing, tolerance analysis and production-line improvement for automotive and medical-device clients.",
      [["Senior Mechanical Engineer","Präzision Werke","Jan 2020","Present",["Lead design reviews for machined assemblies with ±0.01mm tolerances","Reduced scrap rate 26% through fixture redesign and SPC tracking","Mentor a team of four design engineers"]],
       ["Mechanical Engineer","AutoTeile GmbH","May 2016","Dec 2019",["Designed brackets and housings in SolidWorks for two vehicle platforms","Ran FEA studies that removed 18% of part mass safely"]],
       ["Design Engineer","MedForm Systems","Aug 2013","Apr 2016",["Produced drawings and BOMs for surgical instrument trays","Supported ISO 13485 documentation and design-history files"]]],
      ["MSc Mechanical Engineering","TU Munich","Mechanical Engineering","1.7 Grade","2011","2013"],
      ["SolidWorks","Tolerance Analysis","FEA","GD&T","SPC","DFM","Prototyping","Technical Documentation"],
      [["Certified SolidWorks Professional","Dassault Systèmes","2018"],["Six Sigma Black Belt","ASQ","2021"]],
      [["German","Native"],["English","Professional"]],
      ["Fixture Redesign Programme","Standardised workholding across three lines, saving €310k a year."]],
    modern: ["Toronto","Canada","+1 416 555 0142","Product designer crafting clear web and mobile experiences, design systems and research-led interfaces for fintech and health products over 8 years.",
      [["Senior Product Designer","Brightlab Studio","Feb 2021","Present",["Own the design system used by 40+ product engineers","Raised onboarding completion from 41% to 68%","Lead weekly design critiques and research readouts"]],
       ["UX Designer","AppWorks","Jul 2018","Jan 2021",["Designed mobile apps for retail and fintech clients","Ran usability tests with real customers every sprint"]],
       ["UI Designer","NorthPixel Agency","Sep 2016","Jun 2018",["Delivered marketing sites and product UI for 20+ clients","Built icon and illustration libraries for brand consistency"]]],
      ["B.Des Interaction Design","OCAD University","Interaction Design","First Class Honours","2012","2016"],
      ["UX Design","UI Systems","Figma","Prototyping","User Research","Accessibility","Design Tokens","Mobile Design"],
      [["NN/g UX Certification","Nielsen Norman Group","2024"],["Google UX Design Certificate","Google","2021"]],
      [["English","Native"],["Spanish","Conversational"]],
      ["Health App Redesign","Simplified appointment booking; support tickets fell 34% after launch."]],
    "modern-split": ["Denver","United States","+1 303 555 0155","Project manager with 9 years delivering construction-tech and SaaS implementations on time and on budget. PMP-certified, fluent in both boardroom updates and site-level problem solving.",
      [["Senior Project Manager","BuildCloud Inc","Apr 2021","Present",["Deliver 6 concurrent implementations worth $4.2m combined","Keep 98% of milestones on schedule across three years","Run steering committees with C-level client sponsors"]],
       ["Project Manager","Summit Software","Aug 2018","Mar 2021",["Migrated 40 clients to a new platform with zero downtime","Built risk and issue processes adopted company-wide"]],
       ["Project Coordinator","Rocky Mountain IT","Jan 2016","Jul 2018",["Tracked budgets, vendors and deliverables for infrastructure projects","Produced weekly status packs for 15 stakeholders"]]],
      ["BS Business Administration","University of Colorado","Management","3.6 GPA","2011","2015"],
      ["Programme Delivery","Budget Control","Risk Management","Stakeholder Management","Agile & Waterfall","Vendor Management","MS Project","Change Management"],
      [["PMP Project Management","PMI","2020"],["Certified ScrumMaster","Scrum Alliance","2019"]],
      [["English","Native"],["German","Conversational"]],
      ["Migration Factory","Created the repeatable migration runbook used for 40 client moves."]],
    "elegant-sidebar": ["Sydney","Australia","+61 2 5550 0143","HR specialist with 8 years across recruitment, onboarding and employee experience in professional services. Known for warm candidate care and tidy, audit-ready people processes.",
      [["HR Specialist","Harbour Legal Group","Mar 2021","Present",["Run end-to-end hiring for 60+ roles a year across three offices","Redesigned onboarding; new-starter satisfaction rose to 96%","Maintain HRIS data quality for 480 employees"]],
       ["Recruitment Coordinator","PeopleFirst Agency","Jun 2018","Feb 2021",["Screened and scheduled candidates for finance and legal clients","Cut time-to-shortlist from 12 days to 6"]],
       ["HR Administrator","CityCare Health","Feb 2016","May 2018",["Prepared contracts, letters and payroll inputs for 300 staff","Organised training calendars and compliance records"]]],
      ["Bachelor of Human Resource Management","Macquarie University","Human Resources","Distinction","2013","2016"],
      ["Recruitment","Onboarding","HRIS Administration","Employee Relations","Policy Writing","Training Coordination","Payroll Support","Reporting"],
      [["AHRI Certified Practitioner","AHRI","2022"],["SHRM-CP","SHRM","2021"]],
      [["English","Native"],["Mandarin","Conversational"]],
      ["Onboarding Journey Map","Mapped the first 90 days and removed 11 duplicate form requests."]],
    executive: ["London","United Kingdom","+44 20 7946 0958","Chief executive with 18 years leading multi-site services businesses through growth, turnaround and acquisition. Board-trusted, commercially sharp, and relentless about customer outcomes.",
      [["Chief Executive Officer","Northgate Group","Jan 2020","Present",["Lead 240 staff across six sites with a £38m operating budget","Grew revenue 42% in four years while lifting retention to 94%","Completed two acquisitions and integrated them within 12 months"]],
       ["Operations Director","Helix Services","May 2015","Dec 2019",["Ran regional operations for 12 enterprise accounts","Introduced monthly performance reviews across all teams"]],
       ["General Manager","Sterling Facilities","Sep 2010","Apr 2015",["Turned a loss-making division profitable within 18 months","Renegotiated supplier contracts saving £1.4m annually"]]],
      ["MBA Strategy & Operations","London Business School","Strategy","Distinction","2008","2010"],
      ["Strategy","P&L Management","Board Governance","M&A Integration","Leadership","Change Management","Commercial Negotiation","Risk Oversight"],
      [["Chartered Manager","CMI","2023"],["Institute of Directors Certificate","IoD","2019"]],
      [["English","Native"],["French","Professional"]],
      ["Acquisition Integration","Led due diligence and integration of two regional competitors."]],
    leader: ["Manchester","United Kingdom","+44 161 555 0122","Senior manager with 13 years leading customer operations teams of up to 90 people. Builds strong team leaders, fixes broken processes and keeps service levels green under pressure.",
      [["Senior Operations Manager","NorthServe Utilities","Jun 2020","Present",["Lead 90 staff across billing, complaints and field support","Lifted first-contact resolution from 71% to 86%","Delivered £2.1m annual savings through roster redesign"]],
       ["Team Manager","CityConnect Telecom","Mar 2016","May 2020",["Managed 4 team leaders and 48 advisors","Cut average handling time 19% without hurting quality scores"]],
       ["Customer Service Supervisor","RetailDirect","Aug 2012","Feb 2016",["Coached advisors on quality, compliance and difficult calls","Ran daily huddles and performance boards"]]],
      ["BA Business Management","Manchester Metropolitan University","Management","2:1 Honours","2008","2012"],
      ["Team Leadership","Service Operations","Performance Coaching","Roster Planning","Quality Assurance","Complaints Handling","Budget Management","Continuous Improvement"],
      [["ILM Level 5 Leadership","ILM","2021"],["Lean Practitioner","BCS","2018"]],
      [["English","Native"],["Urdu","Conversational"]],
      ["Roster Redesign","Matched staffing to demand curves, saving £2.1m a year."]],
    board: ["Edinburgh","United Kingdom","+44 131 555 0171","Board director and former CFO with 20 years in finance, governance and audit committees across listed and private companies. Brings calm challenge and deep regulatory knowledge.",
      [["Non-Executive Director","Caledonia Financial Group","Sep 2021","Present",["Chair the audit and risk committee of a £900m lender","Oversee regulatory reporting and capital planning","Mentor the executive team on governance maturity"]],
       ["Chief Financial Officer","Highland Retail plc","Apr 2015","Aug 2021",["Led finance for a 210-store retailer through IPO preparation","Refinanced £180m facilities on improved terms"]],
       ["Finance Director","Border Foods Ltd","Jan 2010","Mar 2015",["Built the finance function from 6 to 22 people","Delivered three acquisitions and a new ERP"]]],
      ["BAcc Accounting","University of Edinburgh","Accounting","First Class Honours","1996","2000"],
      ["Corporate Governance","Audit & Risk","Financial Strategy","Regulatory Compliance","M&A","Capital Planning","Board Reporting","Remuneration"],
      [["Fellow Chartered Accountant","ICAS","2005"],["IoD Diploma in Company Direction","IoD","2020"]],
      [["English","Native"],["French","Conversational"]],
      ["IPO Readiness Programme","Prepared governance, controls and reporting for listing."]],
    consulting: ["Chicago","United States","+1 312 555 0190","Management consultant with 8 years advising retail and logistics clients on operating models, cost reduction and digital transformation. Structured thinker, clear writer, trusted in the room.",
      [["Senior Consultant","Meridian Advisory","Feb 2021","Present",["Lead workstreams on cost and operating-model engagements","Delivered $14m verified savings for a national retailer","Coach junior consultants on analysis and client communication"]],
       ["Consultant","Lakeview Strategy","Jul 2018","Jan 2021",["Modelled network redesign for a parcel carrier across 30 depots","Ran client workshops and built implementation roadmaps"]],
       ["Analyst","BrightPath Consulting","Sep 2016","Jun 2018",["Built market-sizing and competitor analyses for FMCG clients","Automated weekly client reporting in Excel and Power BI"]]],
      ["MBA","Kellogg School of Management","Strategy","Honours","2014","2016"],
      ["Operating Models","Cost Reduction","Financial Modelling","Workshop Facilitation","Market Analysis","Power BI","Client Management","Implementation Planning"],
      [["Certified Management Consultant","IMC USA","2022"],["Lean Six Sigma Green Belt","ASQ","2019"]],
      [["English","Native"],["Spanish","Professional"]],
      ["Depot Network Redesign","Redesigned 30-depot network, cutting line-haul cost 11%."]],
    finance: ["New York","United States","+1 212 555 0136","Finance manager with 11 years in FP&A, treasury and financial control for manufacturing and distribution groups. Precise, deadline-driven and fluent in board-level storytelling with numbers.",
      [["Finance Manager","Atlantic Manufacturing","May 2020","Present",["Own forecasting and budgeting for a $260m division","Improved forecast accuracy to within 2% for eight straight quarters","Manage treasury, hedging and banking relationships"]],
       ["Senior FP&A Analyst","Empire Distribution","Oct 2016","Apr 2020",["Built driver-based models for pricing and margin analysis","Automated monthly packs, saving the team 3 days per cycle"]],
       ["Financial Accountant","Hudson Industrial","Jun 2013","Sep 2016",["Prepared statutory accounts and tax packs","Reconciled intercompany balances across 9 entities"]]],
      ["BS Finance","New York University","Finance","Cum Laude","2009","2013"],
      ["FP&A","Forecasting","Treasury","Financial Control","SAP","Advanced Excel","Variance Analysis","Board Reporting"],
      [["Certified Public Accountant","AICPA","2016"],["Chartered Financial Analyst","CFA Institute","2019"]],
      [["English","Native"],["German","Conversational"]],
      ["Driver-Based Forecast Model","Replaced static budgets with rolling driver models division-wide."]],
    classic: ["Toronto","Canada","+1 416 555 0188","Corporate manager with 12 years across administration, procurement and office operations for professional-services firms. The person executives call when something must simply get done properly.",
      [["Corporate Manager","Sterling Law LLP","Jan 2020","Present",["Run operations for a 180-person law firm across two offices","Renegotiated supplier contracts saving $420k annually","Lead facilities, procurement and administrative teams"]],
       ["Office Manager","Bay Street Consulting","Apr 2016","Dec 2019",["Managed budgets, vendors and office moves for 120 staff","Introduced digital filing, cutting retrieval time 70%"]],
       ["Administrative Supervisor","Civic Insurance","Aug 2012","Mar 2016",["Supervised 9 administrators supporting underwriting teams","Standardised templates and correspondence quality checks"]]],
      ["BBA Management","York University","Management","Honours","2008","2012"],
      ["Office Operations","Procurement","Vendor Management","Budget Control","Facilities","Team Supervision","Process Documentation","Executive Support"],
      [["Certified Administrative Professional","IAAP","2018"],["Project Management Certificate","University of Toronto","2016"]],
      [["English","Native"],["French","Professional"]],
      ["Office Consolidation","Merged two offices into one HQ with zero downtime."]],
    it: ["San Francisco","United States","+1 415 555 0149","Software engineer with 8 years building scalable backend services and APIs for fintech platforms processing millions of transactions daily. Strong in system design, testing and mentoring.",
      [["Senior Software Engineer","PayStream","Mar 2021","Present",["Design payment APIs handling 2.4m transactions a day at 99.98% uptime","Led migration from monolith to event-driven services","Mentor 5 engineers; run architecture reviews"]],
       ["Software Engineer","CloudLedger","Jun 2018","Feb 2021",["Built accounting integrations with QuickBooks and Xero","Cut API latency 52% through caching and query tuning"]],
       ["Junior Developer","StartupHub Labs","Jul 2016","May 2018",["Shipped features across a Rails and React product","Wrote integration tests raising coverage from 41% to 78%"]]],
      ["BS Computer Science","UC Berkeley","Computer Science","3.7 GPA","2012","2016"],
      ["Python","Go","PostgreSQL","AWS","Kubernetes","System Design","REST & GraphQL","CI/CD"],
      [["AWS Solutions Architect Associate","Amazon","2022"],["Google Professional Cloud Developer","Google","2023"]],
      [["English","Native"],["Mandarin","Conversational"]],
      ["Payments Event Platform","Designed the event backbone now used by six product teams."]],
    data: ["Seoul","South Korea","+82 2 555 0134","Data scientist with 7 years building forecasting, recommendation and churn models for e-commerce and media platforms. Turns notebooks into production systems that move revenue.",
      [["Senior Data Scientist","ShopKorea","Apr 2021","Present",["Built recommendation models lifting click-through 23%","Own churn prediction used by CRM for 4m customers","Lead a pod of three data scientists and one ML engineer"]],
       ["Data Scientist","MediaWave","Aug 2018","Mar 2021",["Forecast content demand to guide licensing decisions","Automated A/B test analysis for product teams"]],
       ["Data Analyst","RetailMetrics","Jun 2016","Jul 2018",["Built sales dashboards for 200+ store managers","Cleaned and modelled POS data from legacy systems"]]],
      ["MS Statistics","Seoul National University","Statistics","Honours","2014","2016"],
      ["Python","Machine Learning","SQL","Spark","A/B Testing","Forecasting","dbt","Data Visualisation"],
      [["Google Professional ML Engineer","Google","2023"],["AWS Machine Learning Specialty","Amazon","2022"]],
      [["Korean","Native"],["English","Professional"]],
      ["Churn Early-Warning Model","Flags at-risk customers 30 days earlier than the old rule-based system."]],
    cyber: ["Washington","United States","+1 202 555 0117","Cybersecurity specialist with 9 years in SOC operations, incident response and cloud security for financial and government clients. Calm in a crisis, thorough in the write-up.",
      [["Senior Security Analyst","Fortress Financial","Feb 2021","Present",["Lead incident response for a 12,000-endpoint estate","Cut mean time to respond from 9 hours to 2.5 hours","Tune SIEM detections; false positives down 61%"]],
       ["SOC Analyst","Capital Cyber Defence","May 2018","Jan 2021",["Monitored and triaged alerts across 40 client networks","Wrote playbooks for phishing, ransomware and insider cases"]],
       ["IT Security Technician","Federal Systems Group","Sep 2015","Apr 2018",["Patched and hardened Windows and Linux server estates","Ran vulnerability scans and tracked remediation to closure"]]],
      ["BS Cybersecurity","George Mason University","Cybersecurity","Cum Laude","2011","2015"],
      ["Incident Response","SIEM (Splunk)","Threat Hunting","Cloud Security","Vulnerability Management","Network Forensics","MITRE ATT&CK","Security Awareness"],
      [["CISSP","ISC2","2022"],["GIAC Certified Incident Handler","GIAC","2020"]],
      [["English","Native"],["Korean","Conversational"]],
      ["Detection Tuning Programme","Rebuilt alert rules with MITRE mapping across the SOC."]],
    product: ["Los Angeles","United States","+1 310 555 0162","Product manager with 8 years shipping consumer and B2B products from discovery to scale. Obsessed with customer evidence, clear roadmaps and measurable outcomes.",
      [["Senior Product Manager","Streamly","Jun 2021","Present",["Own roadmap for a subscription product with 900k paying users","Launched family plan that added $6.8m annual recurring revenue","Run continuous discovery with weekly customer interviews"]],
       ["Product Manager","ShopBridge","Mar 2018","May 2021",["Shipped seller dashboard used by 30,000 merchants","Lifted activation 19% through guided onboarding"]],
       ["Associate Product Manager","AppWorks LA","Jul 2016","Feb 2018",["Wrote specs and analysed funnels for mobile features","Coordinated releases across iOS, Android and web"]]],
      ["BS Business Administration","UCLA","Marketing","3.6 GPA","2012","2016"],
      ["Product Strategy","Roadmapping","User Research","Analytics","A/B Testing","Stakeholder Management","SQL","Go-to-Market"],
      [["Certified Scrum Product Owner","Scrum Alliance","2019"],["Reforge Product Strategy","Reforge","2022"]],
      [["English","Native"],["Spanish","Professional"]],
      ["Family Plan Launch","Led pricing research and launch; 140k households in year one."]],
    itsystems: ["Leeds","United Kingdom","+44 113 555 0141","IT systems administrator with 10 years keeping networks, servers and user support running for education and healthcare organisations. Methodical, security-minded and great with non-technical users.",
      [["IT Systems Administrator","Northern Health Trust","Jan 2020","Present",["Administer 140 servers and 3,200 user accounts across 8 sites","Led Windows 11 rollout to 2,600 devices with zero clinic downtime","Cut ticket backlog 44% through knowledge-base self-service"]],
       ["Systems Engineer","Leeds City College","May 2016","Dec 2019",["Managed VMware cluster, backups and classroom imaging","Automated account provisioning for 9,000 students"]],
       ["IT Support Technician","Yorkshire Council","Aug 2013","Apr 2016",["Resolved 40+ tickets a week across hardware and software","Deployed printers, phones and meeting-room systems"]]],
      ["BSc Computer Networks","Leeds Beckett University","Networking","2:1 Honours","2010","2013"],
      ["Windows Server","Active Directory","VMware","Microsoft 365","Networking","Backup & Recovery","PowerShell","ITIL Support"],
      [["Microsoft Certified Azure Administrator","Microsoft","2022"],["CompTIA Network+","CompTIA","2017"]],
      [["English","Native"],["Polish","Conversational"]],
      ["Self-Service Knowledge Base","Wrote 180 help articles; password tickets fell 58%."]],
    devops: ["Amsterdam","Netherlands","+31 20 555 0126","DevOps engineer with 7 years building cloud platforms, CI/CD pipelines and observability for high-traffic SaaS products. Automates the boring, documents the rest.",
      [["Senior DevOps Engineer","CloudScale BV","Mar 2021","Present",["Run Kubernetes platform serving 60m requests a day","Cut deploy time from 45 minutes to 6 with GitOps pipelines","Reduced cloud spend 28% through rightsizing and spot fleets"]],
       ["DevOps Engineer","TravelBooker","Jul 2018","Feb 2021",["Migrated workloads from VMs to containers on AWS","Built monitoring and alerting that halved incident detection time"]],
       ["Systems Administrator","DataHost NL","Sep 2016","Jun 2018",["Managed Linux servers, backups and customer migrations","Scripted provisioning with Ansible across 300 hosts"]]],
      ["BSc Computer Science","University of Amsterdam","Computer Science","Honours","2012","2016"],
      ["AWS","Kubernetes","Terraform","CI/CD","Docker","Observability","Linux","Python & Bash"],
      [["AWS DevOps Engineer Professional","Amazon","2023"],["Certified Kubernetes Administrator","CNCF","2021"]],
      [["Dutch","Native"],["English","Professional"]],
      ["GitOps Platform","Self-service deploys for 90 engineers with full audit trails."]],
    sales: ["Dubai","UAE","+971 50 555 0134","Marketing manager with 9 years running paid, social and content campaigns across MENA markets. Turns clicks into qualified pipeline and reports it in language finance respects.",
      [["Marketing Manager","MediaHub Dubai","Apr 2021","Present",["Manage AED 2.4m annual budget across Google, Meta and TikTok","Grew qualified leads 2.4x in twelve months","Lead a team of four across content, design and performance"]],
       ["Growth Specialist","ShopSphere","Aug 2018","Mar 2021",["Built email journeys for 90,000 subscribers","Lifted landing-page conversion by 31% through testing"]],
       ["Marketing Executive","Gulf Retail Group","Jun 2016","Jul 2018",["Ran social calendars for 14 retail brands","Coordinated mall activations and influencer partnerships"]]],
      ["BS Marketing","University of Dubai","Digital Marketing","3.7 CGPA","2012","2016"],
      ["Paid Media","SEO","Social Strategy","Email Marketing","Analytics","Content Planning","Influencer Marketing","Budget Management"],
      [["Google Ads Certification","Google","2025"],["Meta Certified Marketing Professional","Meta","2024"]],
      [["Arabic","Native"],["English","Professional"],["Urdu","Native"]],
      ["Ramadan Campaign 2024","Integrated campaign delivering 3.1x return on ad spend."]],
    "sales-pro": ["Madrid","Spain","+34 91 555 0158","Sales executive with 8 years in B2B technology sales across Iberia. Consistent top-quartile performer who builds pipeline through relationships, not pressure.",
      [["Senior Sales Executive","Tech Iberia","Feb 2021","Present",["Own a €1.9m annual quota; achieved 118% last year","Opened 34 new enterprise accounts in three years","Run quarterly business reviews with key clients"]],
       ["Sales Executive","OficinaPlus","May 2018","Jan 2021",["Sold workplace software to mid-market companies","Grew territory revenue 46% in two years"]],
       ["Business Development Representative","CloudVentas","Sep 2016","Apr 2018",["Booked 25+ qualified meetings a month for account executives","Built outbound sequences in Spanish and English"]]],
      ["Grado en Administración de Empresas","Universidad Complutense","Business","Honours","2012","2016"],
      ["B2B Sales","Pipeline Management","Negotiation","CRM (Salesforce)","Account Planning","Presentations","Forecasting","Territory Planning"],
      [["Salesforce Certified Administrator","Salesforce","2021"],["Miller Heiman Strategic Selling","Korn Ferry","2020"]],
      [["Spanish","Native"],["English","Professional"]],
      ["Enterprise Land-and-Expand","Grew one pilot account into a €380k multi-year agreement."]],
    operations: ["Birmingham","United Kingdom","+44 121 555 0193","Operations manager with 10 years in logistics, warehousing and service delivery. Practical improver who measures everything and keeps teams informed and motivated.",
      [["Operations Manager","Midlands Logistics","Jun 2020","Present",["Run a 200,000 sq ft fulfilment centre with 140 staff","Lifted on-time dispatch to 99.1% across peak season","Cut cost per order 16% through labour planning"]],
       ["Shift Manager","ParcelFlow UK","Mar 2017","May 2020",["Led night shift of 55 operatives and team leaders","Introduced visual management boards on every line"]],
       ["Warehouse Team Leader","RetailServe","Aug 2014","Feb 2017",["Trained new starters and ran daily safety briefings","Improved pick accuracy to 99.7% with scan discipline"]]],
      ["BA Logistics Management","Aston University","Logistics","2:1 Honours","2011","2014"],
      ["Fulfilment Operations","Labour Planning","KPI Management","Health & Safety","Continuous Improvement","Team Leadership","WMS Systems","Budget Control"],
      [["IOSH Managing Safely","IOSH","2019"],["CILT Level 5 Logistics","CILT","2021"]],
      [["English","Native"],["Punjabi","Conversational"]],
      ["Peak Season Plan","Scaled from 90 to 210 staff for peak with zero service failures."]],
    hr: ["Berlin","Germany","+49 30 555 0147","HR manager with 10 years building people functions for growing tech and services companies. Balances empathy with structure: clear policies, fair processes, measurable engagement.",
      [["HR Manager","TechWerk GmbH","Jan 2021","Present",["Lead people team for a 320-person software company","Cut voluntary attrition from 19% to 11% in two years","Designed salary bands and annual review cycle"]],
       ["HR Business Partner","Handel Gruppe","Apr 2017","Dec 2020",["Partnered with operations leaders across 6 sites","Ran engagement surveys and action planning for 900 staff"]],
       ["HR Generalist","StartHub Berlin","Sep 2014","Mar 2017",["Handled recruitment, contracts and onboarding end to end","Set up first HRIS and personnel filing system"]]],
      ["MA Human Resource Management","Humboldt University","Human Resources","1.8 Grade","2012","2014"],
      ["People Strategy","Recruitment","Compensation & Benefits","Employee Relations","Performance Management","HRIS","Employment Law","Engagement"],
      [["SHRM-SCP","SHRM","2022"],["Certified HR Business Partner","AIHR","2020"]],
      [["German","Native"],["English","Professional"]],
      ["Salary Band Framework","Transparent bands adopted across all departments in 2023."]],
    designer: ["Portland","United States","+1 503 555 0129","UX/UI designer with 6 years designing consumer apps and design systems. Research-driven, detail-obsessed, and happiest prototyping with real users in the loop.",
      [["Senior UX/UI Designer","Fernway Health","May 2021","Present",["Lead design for a patient app with 600k monthly users","Raised booking completion from 54% to 81%","Maintain component library used by 3 product teams"]],
       ["Product Designer","Trailhead Outdoors","Aug 2018","Apr 2021",["Designed e-commerce flows and loyalty programme","Ran diary studies with hikers to shape offline mode"]],
       ["Visual Designer","Rose City Studio","Jun 2016","Jul 2018",["Delivered brand and web design for local businesses","Art-directed illustration and icon sets"]]],
      ["BFA Communication Design","Pacific Northwest College of Art","Design","Honours","2012","2016"],
      ["UX Research","Interaction Design","Figma","Design Systems","Prototyping","Accessibility","Visual Design","Usability Testing"],
      [["Google UX Design Certificate","Google","2021"],["NN/g UX Certification","Nielsen Norman Group","2023"]],
      [["English","Native"],["French","Conversational"]],
      ["Patient Booking Redesign","Three-tap booking flow; call-centre volume fell 27%."]],
    graphic: ["Chicago","United States","+1 312 555 0181","Graphic and brand designer with 9 years creating identities, packaging and campaigns for food, retail and cultural clients. Bold typography, disciplined grids, print-perfect files.",
      [["Senior Brand Designer","Studio North","Mar 2020","Present",["Lead identity projects from strategy to rollout","Rebranded a regional grocery chain across 40 stores","Mentor two junior designers; run design critiques"]],
       ["Graphic Designer","PrintWorks Agency","Jun 2017","Feb 2020",["Designed packaging for 30+ consumer products","Produced campaign assets for print, outdoor and social"]],
       ["Junior Designer","City Arts Council","Sep 2015","May 2017",["Designed posters and programmes for seasonal exhibitions","Managed print production with local suppliers"]]],
      ["BFA Graphic Design","School of the Art Institute of Chicago","Graphic Design","Honours","2011","2015"],
      ["Brand Identity","Typography","Packaging","Adobe Creative Suite","Print Production","Art Direction","Layout Design","Illustration"],
      [["Adobe Certified Professional","Adobe","2021"],["Brand Strategy Certificate","Section","2022"]],
      [["English","Native"],["Spanish","Conversational"]],
      ["Grocery Chain Rebrand","New identity and signage rolled out to 40 stores in 5 months."]],
    medical: ["Houston","United States","+1 713 555 0152","Healthcare professional and registered nurse with 12 years across acute care, patient education and clinical quality improvement. Compassionate, precise and trusted by patients and physicians alike.",
      [["Senior Registered Nurse","Memorial City Hospital","Apr 2019","Present",["Coordinate care for a 32-bed medical-surgical unit","Precept new nurses; 14 mentees now practising independently","Led fall-prevention project cutting incidents 41%"]],
       ["Registered Nurse","Gulf Coast Medical Center","Jun 2015","Mar 2019",["Delivered post-surgical care and discharge education","Served on the rapid-response team for deteriorating patients"]],
       ["Staff Nurse","Bayou Community Clinic","Aug 2012","May 2015",["Ran vaccination and chronic-disease clinics","Maintained accurate records in Epic EHR"]]],
      ["BSN Nursing","University of Texas Health","Nursing","Cum Laude","2008","2012"],
      ["Patient Care","Clinical Assessment","Care Coordination","Epic EHR","Patient Education","Quality Improvement","Infection Control","Mentoring"],
      [["Registered Nurse Licence","Texas Board of Nursing","2012"],["Certified Medical-Surgical Nurse","MSNCB","2019"]],
      [["English","Native"],["Spanish","Professional"]],
      ["Fall Prevention Programme","Unit-wide bundle that cut patient falls 41% in a year."]],
    engineering: ["Brisbane","Australia","+61 7 5550 0166","Civil engineer with 11 years designing roads, drainage and land-development projects across Queensland. Chartered, pragmatic, and known for buildable designs that respect budgets.",
      [["Senior Civil Engineer","Queensland Infrastructure Group","Feb 2020","Present",["Lead design of arterial road upgrades worth $85m","Manage a team of six engineers and drafters","Cut design rework 30% with standard detail libraries"]],
       ["Civil Engineer","SunCoast Developments","May 2016","Jan 2020",["Designed stormwater and earthworks for 12 subdivisions","Prepared council submissions and construction documentation"]],
       ["Graduate Engineer","Brisbane City Works","Jan 2013","Apr 2016",["Surveyed sites and modelled drainage in 12d","Inspected construction works for compliance"]]],
      ["BE Civil Engineering","University of Queensland","Civil Engineering","First Class Honours","2009","2012"],
      ["Road Design","Stormwater Modelling","12d & Civil 3D","Project Management","Construction Documentation","Stakeholder Liaison","Cost Estimation","Site Inspection"],
      [["Chartered Professional Engineer","Engineers Australia","2018"],["RPEQ Registration","Queensland Board","2019"]],
      [["English","Native"],["Hindi","Conversational"]],
      ["Arterial Upgrade Design","Staged design keeping traffic flowing through construction."]],
    education: ["Dublin","Ireland","+353 1 555 0144","Education specialist and teacher with 11 years across primary classrooms, curriculum design and teacher training. Believes every child learns best when expectations are high and feedback is kind.",
      [["Education Specialist","National Curriculum Board","Sep 2020","Present",["Design literacy curriculum resources used in 400+ schools","Train teachers through workshops and classroom coaching","Analyse assessment data to target support where it matters"]],
       ["Senior Teacher","St Brigid's Primary School","Aug 2016","Aug 2020",["Led literacy across a 24-class school","Raised reading attainment 18 points in three years"]],
       ["Primary Teacher","Riverside National School","Sep 2013","Jul 2016",["Taught ages 7-11 across all subjects","Ran after-school coding and chess clubs"]]],
      ["MEd Curriculum Studies","Trinity College Dublin","Education","First Class Honours","2018","2020"],
      ["Curriculum Design","Literacy Instruction","Teacher Training","Assessment Analysis","Classroom Management","Inclusive Education","EdTech","Mentoring"],
      [["Teaching Council Registration","Teaching Council Ireland","2013"],["Google Certified Educator","Google","2021"]],
      [["English","Native"],["Irish","Professional"]],
      ["National Literacy Toolkit","Resource pack adopted by 400+ primary schools."]],
    legal: ["London","United Kingdom","+44 20 7946 0772","Legal advisor with 12 years in commercial contracts, compliance and dispute resolution for technology and financial-services clients. Clear advice, careful drafting, no surprises.",
      [["Senior Legal Advisor","Sterling Chambers","Jan 2020","Present",["Advise on commercial contracts worth £120m annually","Lead GDPR and regulatory compliance programme","Train business teams on contract risk in plain English"]],
       ["Solicitor","Harbour & Finch LLP","Jun 2015","Dec 2019",["Drafted and negotiated SaaS and outsourcing agreements","Managed disclosure in two major commercial disputes"]],
       ["Trainee Solicitor","City Law Partnership","Sep 2012","May 2015",["Rotated through corporate, litigation and employment seats","Prepared bundles, research notes and client updates"]]],
      ["LLB Law","King's College London","Law","First Class Honours","2009","2012"],
      ["Commercial Contracts","Compliance","GDPR","Negotiation","Dispute Resolution","Legal Research","Risk Management","Training"],
      [["Solicitor of England & Wales","SRA","2015"],["Certified Information Privacy Professional","IAPP","2020"]],
      [["English","Native"],["French","Professional"]],
      ["Contract Playbook","Plain-English playbook cutting negotiation cycles by a third."]],
    teacher: ["Cambridge","United Kingdom","+44 1223 555 0138","Research scientist with 13 years in molecular biology, 28 peer-reviewed publications and a track record of winning competitive grant funding and supervising doctoral researchers.",
      [["Senior Research Scientist","Cambridge Institute of Biology","Oct 2019","Present",["Lead a lab of 7 studying protein folding pathways","Secured £1.9m in grant funding since 2020","Supervise 4 PhD students to completion"]],
       ["Postdoctoral Researcher","Oxford Biochemistry","Sep 2015","Sep 2019",["Published 11 papers on enzyme kinetics","Built automated assay pipelines used by three groups"]],
       ["Doctoral Researcher","Imperial College London","Oct 2011","Aug 2015",["Completed PhD on structural biology of membrane proteins","Presented at 6 international conferences"]]],
      ["PhD Molecular Biology","Imperial College London","Molecular Biology","Pass with Commendation","2011","2015"],
      ["Molecular Biology","Grant Writing","Data Analysis","Lab Leadership","Scientific Writing","Peer Review","Python","Supervision"],
      [["Fellow of the Royal Society of Biology","RSB","2022"],["EMBO Young Investigator","EMBO","2020"]],
      [["English","Native"],["German","Professional"]],
      ["Protein Folding Atlas","Open dataset cited by 140+ papers since release."]],
    fresh: ["Lahore","Pakistan","+92 300 555 0145","Graduate engineer with internship experience in manufacturing and a final-year project in predictive maintenance. Quick learner, strong in CAD and data tools, ready to contribute from day one.",
      [["Engineering Intern","Punjab Manufacturing Co","Jun 2024","Aug 2024",["Shadowed production engineers on two assembly lines","Built a downtime tracker that highlighted the top 5 stoppage causes","Presented improvement ideas to plant management"]],
       ["Final-Year Project Lead","University of Engineering Lahore","Sep 2023","May 2024",["Led a team of four building a vibration-based fault detector","Achieved 92% fault classification accuracy on test rigs"]],
       ["Workshop Assistant","City Technical Institute","Jan 2023","May 2023",["Helped run CNC and fitting workshops for diploma students","Maintained tool inventory and safety checklists"]]],
      ["BS Mechanical Engineering","UET Lahore","Mechanical Engineering","3.6 CGPA","2020","2024"],
      ["SolidWorks","MATLAB","Python","Data Analysis","Technical Drawing","MS Excel","Teamwork","Problem Solving"],
      [["SolidWorks Associate","Dassault Systèmes","2024"],["Google Data Analytics Certificate","Google","2023"]],
      [["Urdu","Native"],["English","Professional"],["Punjabi","Native"]],
      ["Predictive Maintenance Rig","Low-cost sensor rig detecting bearing faults before failure."]],
    us: ["Phoenix","United States","+1 602 555 0179","Sales consultant with 7 years selling B2B services across the Southwest. Consistent quota-beater who builds territory plans, works the phones and keeps CRM spotless.",
      [["Senior Sales Consultant","Desert Peak Services","Mar 2021","Present",["Carry a $1.4m quota; finished at 121% last year","Opened 28 new accounts across Arizona and Nevada","Run discovery calls and multi-stakeholder proposals"]],
       ["Sales Consultant","Southwest Business Group","Jun 2018","Feb 2021",["Sold managed services to companies of 50-500 staff","Grew book of business 58% in two years"]],
       ["Inside Sales Representative","Valley Telecom","Aug 2016","May 2018",["Made 60+ outbound calls daily; top SDR three quarters running","Qualified leads and booked meetings for field reps"]]],
      ["BS Marketing","Arizona State University","Marketing","3.5 GPA","2012","2016"],
      ["B2B Sales","Territory Planning","Salesforce","Negotiation","Prospecting","Presentations","Forecasting","Account Management"],
      [["Salesforce Certified Administrator","Salesforce","2020"],["Challenger Sales Training","Challenger Inc","2019"]],
      [["English","Native"],["Spanish","Professional"]],
      ["Territory Turnaround","Took the lowest-ranked territory to number two in a year."]],
    uk: ["Leeds","United Kingdom","+44 113 555 0161","Career professional with 9 years in customer operations and team leadership for retail and utilities. Reliable, organised and known for turning service problems into loyal customers.",
      [["Customer Operations Lead","Northern Retail Group","Apr 2021","Present",["Lead a team of 22 across phone, email and live chat","Raised customer satisfaction from 82% to 93%","Introduced quality coaching that cut repeat contacts 24%"]],
       ["Team Leader","Yorkshire Utilities","Jul 2018","Mar 2021",["Managed billing queries and vulnerable-customer support","Delivered training for 60 new starters"]],
       ["Customer Advisor","City Stores","Sep 2015","Jun 2018",["Resolved enquiries and complaints at first contact","Consistently top-quartile quality scores"]]],
      ["BA Business Studies","Leeds Beckett University","Business","2:1 Honours","2012","2015"],
      ["Customer Operations","Team Leadership","Quality Coaching","Complaints Resolution","CRM Systems","Training","KPI Reporting","Process Improvement"],
      [["ILM Level 3 Leadership","ILM","2020"],["Institute of Customer Service Award","ICS","2019"]],
      [["English","Native"],["Polish","Conversational"]],
      ["Quality Coaching Framework","Weekly coaching cycle adopted by three departments."]],
    europass: ["Lyon","France","+33 4 5550 0123","Software engineer with 8 years building web platforms for European public-sector and logistics clients. Structured, multilingual and at home with cross-border teams and documentation.",
      [["Senior Software Engineer","LogiEurope SAS","Feb 2021","Present",["Lead development of a shipment-tracking platform in 6 countries","Cut release defects 43% with contract testing","Mentor junior developers across Lyon and Porto teams"]],
       ["Software Engineer","Ville Numérique","Jun 2017","Jan 2021",["Built citizen-service portals used by 300,000 residents","Implemented accessibility to WCAG 2.1 AA standard"]],
       ["Junior Developer","WebAtelier","Sep 2015","May 2017",["Developed e-commerce sites for regional retailers","Maintained legacy PHP systems and migrations"]]],
      ["Master Informatique","Université Lyon 1","Computer Science","Mention Bien","2013","2015"],
      ["Java","Spring Boot","Angular","PostgreSQL","Docker","Accessibility","REST APIs","Agile Delivery"],
      [["Oracle Certified Java Professional","Oracle","2019"],["PSM I Scrum Master","Scrum.org","2021"]],
      [["French","Native"],["English","Professional"],["Portuguese","Conversational"]],
      ["Cross-Border Tracking Platform","Real-time shipment visibility across six EU countries."]],
    gulf: ["Dubai","UAE","+971 55 555 0148","Operations manager with 10 years across logistics, facilities and service delivery in the UAE and Saudi Arabia. GCC-experienced, Arabic-speaking and ready for immediate joining.",
      [["Operations Manager","GulfServe Facilities","Jan 2021","Present",["Manage service delivery for 14 commercial sites in Dubai","Lead 120 staff across cleaning, security and maintenance","Lifted client satisfaction scores to 95%"]],
       ["Assistant Operations Manager","Riyadh Logistics Co","May 2017","Dec 2020",["Coordinated warehouse and transport operations for FMCG clients","Cut delivery delays 32% through route planning"]],
       ["Operations Supervisor","Emirates Retail Services","Aug 2014","Apr 2017",["Supervised daily store-support operations for 22 outlets","Trained staff on safety and customer-service standards"]]],
      ["BBA Operations Management","University of Dubai","Operations","3.5 CGPA","2010","2014"],
      ["Operations Management","Facilities Services","Team Leadership","Client Relations","Route Planning","Health & Safety","Budget Control","Reporting"],
      [["NEBOSH Health & Safety Certificate","NEBOSH","2020"],["Lean Six Sigma Yellow Belt","ASQ","2019"]],
      [["Arabic","Native"],["English","Professional"],["Urdu","Conversational"]],
      ["Multi-Site Service Rollout","Mobilised 14 sites in 60 days with full staffing."]]
    };

    const d = DETAILS[t.id];
    if (d) {
      s.personal.city = d[0]; s.personal.country = d[1]; s.personal.phone = d[2];
      s.personal.whatsapp = ""; s.personal.linkedin =
        "linkedin.com/in/" + s.personal.name.toLowerCase().replace(/[^a-z ]/g,"").replace(/\s+/g,"");
      s.personal.github = ["it","data","cyber","devops","itsystems","compact"].includes(t.id)
        ? "github.com/" + s.personal.name.toLowerCase().replace(/[^a-z ]/g,"").replace(/\s+/g,"") : "";
      s.summary = d[3];
      s.lists.experience = d[4].map(e => ({ title: e[0], company: e[1], city: d[0], country: d[1],
        start: e[2], end: e[3] === "Present" ? "" : e[3], current: e[3] === "Present",
        duties: e[4].join("\n"), achievements: "", skillsUsed: "" }));
      s.lists.education = [{ degree: d[5][0], institute: d[5][1], major: d[5][2], grade: d[5][3],
        start: d[5][4], end: d[5][5], city: d[0], board: "", level: "", minor: "" }];
      s.lists.skills = d[6].map(n => ({ name: n, category: "Technical", level: "" }));
      s.lists.certifications = d[7].map(c => ({ name: c[0], issuer: c[1], year: c[2] }));
      s.lists.languages = d[8].map(l => ({ name: l[0], level: l[1] }));
      s.lists.projects = [{ name: d[9][0], desc: d[9][1], link: "" }];
      s.sectionsOrder = ["summary","experience","education","skills","projects","certifications","languages","personalExtra"];
      s.hiddenSections = ["personalExtra"];
    }
    if (!t.ats && typeof portrait === "function") { s.showPhoto = true;
      const skins=["#F2C9A4","#E8B48C","#C98A5E","#8A5A3B"], hairs=["#2A2118","#4A2F22","#1F2328","#6B6B6B"];
      const h=[...t.id].reduce((a,c)=>a+c.charCodeAt(0),0);
      s.personal.photo = portrait({bg:"#DCE6F2",ring:"#B9CBE4",skin:skins[h%4],hair:hairs[h%4],
        suit:t.dark,long:h%2===0,tie:h%3===0?t.accent:""}); }
    if (t.id === "gulf") {
      s.showExtra = true;
      s.extra = { fatherName: "Muhammad Raza", cnic: "35202-1234567-1",
        dob: "12 March 1998", gender: "Male", marital: "Single",
        nationality: "Pakistani", religion: "", passport: "", licence: "Car", visa: "" };
      s.hiddenSections = [];
    }
    return s;
  }

  /* Illustrated professional portrait (no real person) as an inline SVG
     data URI, so hero templates show a proper photo in the header. */
  function portrait(o) {
    const hair = o.long
      ? `<path d="M62 108c-6-44 8-76 38-76s44 32 38 76l-4 34H66z" fill="${o.hair}"/>`
      : `<path d="M66 78c0-26 15-42 34-42s34 16 34 42c0 4-2 6-5 4-4-14-13-20-29-20s-25 6-29 20c-3 2-5 0-5-4z" fill="${o.hair}"/>`;
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200">` +
      `<rect width="200" height="200" fill="${o.bg}"/>` +
      `<circle cx="100" cy="86" r="62" fill="${o.ring}"/>` + hair +
      `<ellipse cx="100" cy="86" rx="30" ry="34" fill="${o.skin}"/>` +
      (o.long ? `<path d="M70 84c-2-30 12-46 30-46s32 16 30 46c-6-18-16-26-30-26s-24 8-30 26z" fill="${o.hair}"/>` : "") +
      `<circle cx="89" cy="86" r="3" fill="#26303a"/><circle cx="111" cy="86" r="3" fill="#26303a"/>` +
      `<path d="M90 102q10 7 20 0" stroke="#8a5a44" stroke-width="3" fill="none" stroke-linecap="round"/>` +
      `<path d="M100 116c-34 0-58 16-64 44l-3 40h134l-3-40c-6-28-30-44-64-44z" fill="${o.suit}"/>` +
      `<path d="M84 122l16 30 16-30-16-6z" fill="#ffffff"/>` +
      (o.tie ? `<path d="M100 128l-5 8 5 26 5-26z" fill="${o.tie}"/>` : "") +
      `</svg>`;
    return "data:image/svg+xml," + encodeURIComponent(svg);
  }

  /* Hero cards: standard-format CVs (header with photo, summary,
     experience, education, skills) with deliberately different fictional
     people so the three templates never read as "the same template". */
  function heroSample(t) {
    const s = sampleFor(t);
    const people = {
      executive: { name: "Sarah Mitchell", title: "Chief Operating Officer", city: "London", country: "United Kingdom",
        email: "sarah.mitchell@example.com", phone: "+44 20 7946 0958", whatsapp: "", linkedin: "linkedin.com/in/sarahmitchell",
        photo: portrait({bg:"#DCE6F2",ring:"#B9CBE4",skin:"#F2C9A4",hair:"#4A2F22",suit:"#16283F",long:true}),
        summary: "Operations leader with 14 years scaling multi-site teams, budgets and service delivery across three countries.",
        exp: [["Chief Operating Officer","Northgate Group"],["Operations Director","Helix Services"]],
        skills: ["Strategy","P&L Management","Leadership","Governance","Change","Board Reporting"],
        degree: "MBA", institute: "London Business School", board: "", major: "Strategy & Operations", grade: "Distinction",
        duties: ["Lead 240 staff across six sites with a £38m operating budget\nCut service costs 18% while lifting client retention to 94%","Ran regional operations for 12 enterprise accounts\nIntroduced monthly performance reviews across all teams"],
        langs: [["English","Native"],["French","Professional"]], cert: ["Chartered Manager (CMI)","CMI","2023"] },
      modern: { name: "Daniel Carter", title: "Senior Product Designer", city: "Toronto", country: "Canada",
        email: "daniel.carter@example.com", phone: "+1 416 555 0142", whatsapp: "", linkedin: "linkedin.com/in/danielcarter",
        photo: portrait({bg:"#D9EFEA",ring:"#A9D8CE",skin:"#E8B48C",hair:"#1F2328",suit:"#0A5C5B",tie:"#0E7C7B"}),
        summary: "Product designer crafting clear web and mobile experiences, design systems and research-led interfaces.",
        exp: [["Senior Product Designer","Brightlab Studio"],["UX Designer","AppWorks"]],
        skills: ["UX Design","UI Systems","Figma","Prototyping","Research","Accessibility"],
        degree: "B.Des Interaction Design", institute: "OCAD University", board: "", major: "Interaction Design", grade: "First Class Honours",
        duties: ["Own design system used by 40+ product engineers\nRaised onboarding completion from 41% to 68%","Designed mobile apps for retail and fintech clients\nRan weekly usability tests with real customers"],
        langs: [["English","Native"],["Spanish","Conversational"]], cert: ["NN/g UX Certification","Nielsen Norman Group","2024"] },
      sales: { name: "Zara Ahmed", title: "Digital Marketing Manager", city: "Dubai", country: "UAE",
        email: "zara.ahmed@example.com", phone: "+971 50 555 0134", whatsapp: "", linkedin: "linkedin.com/in/zaraahmed",
        photo: portrait({bg:"#FDE8D3",ring:"#F7C894",skin:"#C98A5E",hair:"#201612",suit:"#9A3408",long:true}),
        summary: "Growth marketer running paid, social and content campaigns that turn clicks into qualified pipeline.",
        exp: [["Digital Marketing Manager","MediaHub"],["Growth Specialist","ShopSphere"]],
        skills: ["Paid Ads","SEO","Social Media","Analytics","Content","Email Marketing"],
        degree: "BS Marketing", institute: "University of Dubai", board: "", major: "Digital Marketing", grade: "3.7 CGPA",
        duties: ["Manage paid campaigns across Google, Meta and TikTok\nGrew qualified leads 2.4x in twelve months","Built email journeys for 90,000 subscribers\nLifted landing-page conversion by 31%"],
        langs: [["English","Professional"],["Arabic","Native"],["Urdu","Native"]], cert: ["Google Ads Certification","Google","2025"] }
    }[t.id];
    if (!people) return s;
    Object.assign(s.personal, people);
    s.summary = people.summary;
    s.lists.experience.forEach((e, i) => { if (people.exp[i]) { e.title = people.exp[i][0]; e.company = people.exp[i][1]; e.city = people.city; e.duties = people.duties[i] || ""; e.achievements = ""; } });
    s.lists.skills.forEach((sk, i) => { sk.name = people.skills[i] || sk.name; });
    if (s.lists.education[0]) { const ed = s.lists.education[0]; ed.degree = people.degree; ed.institute = people.institute; ed.city = people.city; ed.board = people.board; ed.major = people.major; ed.grade = people.grade; }
    s.lists.languages = people.langs.map(([name, level]) => ({ name, level }));
    s.lists.certifications = [{ name: people.cert[0], issuer: people.cert[1], year: people.cert[2] }];
    s.showPhoto = true;
    /* Standard CV format: summary, experience, education, skills first. */
    s.sectionsOrder = ["summary", "experience", "education", "skills", "certifications", "languages"];
    s.hiddenSections = ["personalExtra", "projects", "internships", "volunteer"];
    s.lists.projects = [];
    return s;
  }
  function scaleThumbs(scope) {
    scope.querySelectorAll("[data-thumb]").forEach(el => {
      const wrap = el.parentElement;
      if (wrap.clientWidth) el.style.transform = "scale(" + (wrap.clientWidth / 794) + ")";
    });
  }
  function tplCard(t) {
    return `<article class="tpl-card" data-tpl-card="${t.id}">
      <div class="thumb-wrap"><div class="thumb-scale" data-thumb="${t.id}">${C.renderCV(sampleFor(t))}</div></div>
      <div class="tpl-meta">
        <p class="tpl-name">${esc(t.name)}</p>
        <p class="tpl-desc">${esc(t.desc)}</p>
        <span class="tpl-tags"><span class="badge ${t.ats ? "ats" : "design"}">${t.ats ? "ATS-friendly" : "Design-led"}</span>${t.cat ? `<span class="badge cat">${esc(t.cat)}</span>` : ""}${t.market && t.market!=="Global" ? `<span class="badge cat">${esc(t.market)}</span>` : ""}${(t.tags||[]).filter(x=>x!=="ats").map(x=>`<span class="badge cat">${esc(x[0].toUpperCase()+x.slice(1))}</span>`).join("")}</span>
        <a class="btn small primary" href="/builder/?template=${t.id}">Use This Template</a>
      </div></article>`;
  }
  function matches(t, filter) {
    if (filter === "all") return true;
    if (filter === "ats") return t.ats;
    if (filter === "design") return !t.ats;
    if (t.cat === filter) return true;
    return (t.tags || []).includes(filter);
  }

  /* ---- Home: cone-spin template showcase + strip ---- */
  const hero = document.getElementById("heroPreviews");
  if (hero) {
    const picks = ["executive", "modern", "sales"] /* distinctly different professional styles: navy/gold executive, teal two-column, orange sales */.map(id => C.TEMPLATES.find(t => t.id === id))
      .concat([{ id: "custom", name: "Custom Made", custom: true }]);
    const face = t => t.custom
      ? `<span class="thumb-wrap custom-blank"><span class="custom-blank-inner">
           <span class="custom-eyebrow">AI Template Studio</span>
           <span class="custom-plus" aria-hidden="true">+</span>
           <strong>Custom Made</strong><span class="custom-rule" aria-hidden="true"></span>
           <small>Start from blank</small></span></span>`
      : `<span class="thumb-wrap"><span class="thumb-scale" data-thumb="${t.id}">${C.renderCV(heroSample(t))}</span></span>`;
    hero.innerHTML = `<div class="hero-showcase cone-showcase" role="region" aria-roledescription="carousel"
        aria-label="Featured CV templates">
      <div class="cone-stage" id="coneStage">` +
      picks.map((t, i) =>
        `<a class="cone-card" data-template="${t.id}" href="${t.custom ? "/builder/?blank=custom" : "/builder/?template=" + t.id}" data-slide="${i}"
           aria-label="${t.custom ? "Start from a blank custom CV" : "Use the " + esc(t.name) + " template"}">${face(t)}
           <span class="cone-card-name">${esc(t.name)}</span></a>`).join("") +
      `</div>
      <div class="carousel-controls">
         <button type="button" class="carousel-btn" id="carouselPrev" aria-label="Previous template">&#8592;</button>
         <div class="carousel-dots" role="tablist" aria-label="Choose template">` +
      picks.map((t, i) =>
        `<button type="button" class="carousel-dot${i === 0 ? " active" : ""}" data-dot="${i}"
           aria-label="Show ${esc(t.name)}" aria-current="${i === 0}"><span><i></i></span></button>`).join("") +
      `</div>
         <button type="button" class="carousel-btn" id="carouselNext" aria-label="Next template">&#8594;</button>
       </div></div>`;
    scaleThumbs(hero);
    const cards = [...hero.querySelectorAll(".cone-card")];
    const dots = [...hero.querySelectorAll(".carousel-dot")];
    const stage = hero.querySelector(".cone-stage");
    const showcase = hero.querySelector(".hero-showcase");
    const N = cards.length;
    /* Cone spin: cards travel a cone/frustum path. The front card is
       lower, larger and perfectly straight (flat, no tilt); side cards
       rise slightly and tilt a little (rotateY + a touch of rotateZ);
       the back card sits higher and smaller, peeking over the top.
       Continuous auto-spin 24deg/s = full 360 in 15s. Hover stops the
       auto-spin and mouse movement then spins it by hand; drag and
       horizontal wheel also rotate. Cards are fully opaque. */
    const AUTO_DEG_PER_SEC = 24; /* 360 / 15s */
    let angle = 0, targetAngle = null, hovering = false, focusWithin = false;
    let lastX = null, drag = null, touch = null, suppressClick = false;
    let lastMoveAt = 0, active = 0;
    const mod = (a, n) => ((a % n) + n) % n;
    const paused = () => hovering || focusWithin || document.hidden;
    function layout() {
      const w = stage.clientWidth || 600;
      const cardW = cards[0].offsetWidth || 280;
      const rx = Math.max(64, Math.min(228, w / 2 - cardW * 0.30));
      const lift = w < 520 ? 26 : 38; /* cone height: front low, back high */
      cards.forEach((el, i) => {
        const th = (angle + i * 90) * Math.PI / 180;
        const s = Math.sin(th), d = Math.cos(th); /* d: 1 front, -1 back */
        const t = (d + 1) / 2;                   /* 1 front, 0 back */
        const cone = 0.80 + 0.20 * t;            /* cone: wider at front */
        const x = s * rx * cone;
        const y = t * lift * 0.62 - Math.pow(1 - t, 2) * lift * 3.4;
        const scale = 0.60 + 0.42 * Math.pow(t, 1.15);
        const rotY = -s * 26;                    /* sides tilt a little */
        const rotZ = s * 3.5;
        el.style.transform =
          `translate(-50%,-50%) translate(${x.toFixed(1)}px,${y.toFixed(1)}px)` +
          ` perspective(1100px) rotateY(${rotY.toFixed(2)}deg) rotateZ(${rotZ.toFixed(2)}deg)` +
          ` scale(${scale.toFixed(3)})`;
        el.style.zIndex = String(Math.round(10 + d * 9));
        el.style.filter = `brightness(${(0.945 + 0.055 * t).toFixed(3)}) saturate(${(0.94 + 0.06 * t).toFixed(3)})`;
        el.classList.toggle("is-front", d > 0.92);
      });
      const front = mod(Math.round(-angle / 90), N);
      if (front !== active) {
        active = front;
        dots.forEach((dt, j) => {
          dt.classList.toggle("active", j === active);
          dt.setAttribute("aria-current", j === active ? "true" : "false");
        });
        hero.dataset.activeSlide = active;
      }
    }
    let lastT = performance.now(), rafId = null, stallTimer = null;
    function frame(now) {
      rafId = requestAnimationFrame(frame);
      const dt = Math.min(0.25, (now - lastT) / 1000);
      lastT = now;
      if (targetAngle !== null) {
        const diff = targetAngle - angle;
        if (Math.abs(diff) < 0.05) { angle = targetAngle; targetAngle = null; }
        else angle += diff * Math.min(1, dt * 7);
      } else if (!paused()) {
        angle -= AUTO_DEG_PER_SEC * dt;
      }
      layout();
    }
    function startLoop() {
      if (rafId === null) { lastT = performance.now(); rafId = requestAnimationFrame(frame); }
    }
    startLoop();
    /* Revive a stalled rAF loop (background tab / throttling). */
    stallTimer = setInterval(() => {
      if (performance.now() - lastT > 1200 && !document.hidden) {
        if (rafId !== null) cancelAnimationFrame(rafId);
        rafId = null; startLoop();
      }
    }, 1000);
    const goTo = i => {
      const want = -mod(i, N) * 90;
      let delta = mod(want - angle + 180, 360) - 180;
      targetAngle = angle + delta;
    };
    const stepBy = d => { targetAngle = (targetAngle === null ? angle : targetAngle) - d * 90; };
    hero.querySelector("#carouselNext").addEventListener("click", () => stepBy(1));
    hero.querySelector("#carouselPrev").addEventListener("click", () => stepBy(-1));
    dots.forEach(dt => dt.addEventListener("click", () => goTo(+dt.dataset.dot)));
    cards.forEach(el => el.addEventListener("click", e => {
      if (suppressClick) { e.preventDefault(); suppressClick = false; }
    }));
    /* Hover stops auto-spin; moving the mouse then spins by hand. */
    showcase.addEventListener("mouseenter", e => { hovering = true; lastX = e.clientX; });
    showcase.addEventListener("mouseleave", () => { hovering = false; lastX = null; });
    showcase.addEventListener("mousemove", e => {
      if (!hovering || drag) { lastX = e.clientX; return; }
      if (lastX !== null) {
        const dx = e.clientX - lastX;
        if (dx) { targetAngle = null; angle -= dx * 0.5; lastMoveAt = performance.now(); }
      }
      lastX = e.clientX;
    });
    hero.addEventListener("focusin", () => { focusWithin = true; });
    hero.addEventListener("focusout", () => { focusWithin = false; });
    /* Drag / swipe rotates the cone. */
    showcase.addEventListener("pointerdown", e => {
      if (e.button !== 0 || e.target.closest(".carousel-controls")) return;
      drag = { x: e.clientX, moved: false };
      showcase.classList.add("dragging");
    });
    window.addEventListener("pointermove", e => {
      if (!drag) return;
      const dx = e.clientX - drag.x;
      if (Math.abs(dx) > 6) drag.moved = true;
      if (drag.moved) { targetAngle = null; angle -= (e.movementX || 0) * 0.5; }
    });
    const endDrag = () => {
      if (!drag) return;
      if (drag.moved) suppressClick = true;
      drag = null;
      showcase.classList.remove("dragging");
    };
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
    showcase.addEventListener("dragstart", e => e.preventDefault());
    showcase.addEventListener("touchstart", e => {
      touch = { x: e.changedTouches[0].clientX };
    }, { passive: true });
    showcase.addEventListener("touchmove", e => {
      if (!touch) return;
      const x = e.changedTouches[0].clientX;
      targetAngle = null; angle -= (x - touch.x) * 0.5;
      touch.x = x;
    }, { passive: true });
    showcase.addEventListener("touchend", () => { touch = null; }, { passive: true });
    /* Horizontal wheel / trackpad (or Shift+wheel) rotates; vertical
       page scrolling is left alone. */
    showcase.addEventListener("wheel", e => {
      const raw = e.shiftKey ? e.deltaY : e.deltaX;
      if (!e.shiftKey && Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
      if (!raw) return;
      e.preventDefault();
      targetAngle = null;
      angle -= raw * 0.35;
    }, { passive: false });
    window.__absloCarousel = {
      show: i => goTo(i),
      setAngle: a => { targetAngle = null; angle = a; layout(); },
      refresh() { scaleThumbs(hero); layout(); },
      get active() { return active; },
      get angle() { return angle; },
      get running() { return !paused() && targetAngle === null; },
      get hovering() { return hovering; }, count: N, speed: AUTO_DEG_PER_SEC };
    hero.dataset.activeSlide = 0;
    layout();
  }
  const strip = document.getElementById("homeTplStrip");
  if (strip) {
    const renderStrip = filter => {
      strip.innerHTML = C.TEMPLATES.filter(t => matches(t, filter)).map(tplCard).join("");
      scaleThumbs(strip);
    };
    renderStrip("all");
    document.querySelectorAll("[data-home-filter]").forEach(b =>
      b.addEventListener("click", () => {
        document.querySelectorAll("[data-home-filter]").forEach(x => x.classList.remove("active"));
        b.classList.add("active");
        renderStrip(b.dataset.homeFilter);
      }));
  }

  /* ---- Template gallery ---- */
  const gallery = document.getElementById("tplGallery");
  if (gallery) {
    let gFilter = "all", gQuery = "";
    const renderGallery = () => {
      const list = C.TEMPLATES.filter(t => matches(t, gFilter) &&
        (t.name + " " + t.desc).toLowerCase().includes(gQuery));
      gallery.innerHTML = list.length ? list.map(tplCard).join("") :
        '<p class="empty-note">No templates match. Try another filter or search.</p>';
      const c = document.getElementById("tplCount");
      if (c) c.textContent = list.length + " of " + C.TEMPLATES.length + " templates";
      scaleThumbs(gallery);
    };
    renderGallery();
    document.querySelectorAll("[data-filter]").forEach(b =>
      b.addEventListener("click", () => {
        document.querySelectorAll("[data-filter]").forEach(x => x.classList.remove("active"));
        b.classList.add("active");
        gFilter = b.dataset.filter;
        renderGallery();
      }));
    const search = document.getElementById("tplSearch");
    if (search) search.addEventListener("input", () => {
      gQuery = search.value.trim().toLowerCase(); renderGallery(); });
  }
  window.addEventListener("resize", () => {
    if (hero && window.__absloCarousel) window.__absloCarousel.refresh();
    else if (hero) scaleThumbs(hero);
    if (strip) scaleThumbs(strip);
    if (gallery) scaleThumbs(gallery);
  });

  /* ---- CV Checker page ---- */
  const checkerRoot = document.getElementById("checkerRoot");
  if (checkerRoot) {
    let store = C.loadStore();
    store.cvs = store.cvs.map(C.normalizeCV);
    let s = C.activeCV(store);
    const select = document.getElementById("checkerCvSelect");
    const results = document.getElementById("checkerResults");
    const preview = document.getElementById("checkerPreview");
    function render() {
      select.innerHTML = store.cvs.map(c =>
        `<option value="${esc(c.id)}" ${c.id === s.id ? "selected" : ""}>${esc(c.label)}</option>`).join("");
      preview.innerHTML = C.renderCV(s);
      fit();
      run();
    }
    function fit() {
      const wrap = preview.parentElement;
      const avail = wrap.clientWidth;
      if (!avail) return;
      const w = s.pageSize === "Letter" ? 816 : 794;
      const scale = Math.min(1, avail / w);
      preview.style.width = w + "px";
      preview.style.transform = "scale(" + scale + ")";
      preview.style.transformOrigin = "top left";
      wrap.style.height = (preview.firstElementChild.offsetHeight * scale) + "px";
    }
    function run() {
      const cvEl = preview.querySelector(".cv");
      const pageH = s.pageSize === "Letter" ? 1056 : 1123;
      const pages = cvEl ? Math.max(1, Math.ceil(cvEl.offsetHeight / pageH)) : 1;
      const items = C.checkCV(s, { pages });
      const groups = [
        ["bad", "Must fix", "×"], ["warn", "Improvement opportunities", "!"],
        ["ok", "Strengths", "✓"]];
      const counts = {};
      groups.forEach(([lvl]) => counts[lvl] = items.filter(i => i.level === lvl).length);
      const summary = document.getElementById("checkerSummary");
      if (summary) summary.innerHTML = `<div class="checker-summary">
        <div class="sum-card bad"><div class="sum-num">${counts.bad}</div><div class="sum-label">Must fix</div></div>
        <div class="sum-card warn"><div class="sum-num">${counts.warn}</div><div class="sum-label">Suggestions</div></div>
        <div class="sum-card ok"><div class="sum-num">${counts.ok}</div><div class="sum-label">Strengths</div></div>
      </div>
      <p class="note">No score and no ATS percentage — just an honest checklist of
      missing sections, bullet quality, dates and formatting.</p>`;
      results.innerHTML = groups.map(([lvl, title, mark]) => {
        const list = items.filter(i => i.level === lvl);
        if (!list.length) return "";
        return `<div class="check-group"><h3>${title} (${list.length})</h3>
        <ul class="check-list">${list.map(i => `
          <li class="${i.level}"><span class="mark" aria-hidden="true">${mark}</span>
            <p>${esc(i.text)}${i.detail ? `<small>${esc(i.detail)}</small>` : ""}</p>
            ${i.level !== "ok" ? `<a class="mini-btn" href="/builder/">Fix in builder</a>` : ""}
          </li>`).join("")}</ul></div>`;
      }).join("");
    }
    select.addEventListener("change", e => {
      store.activeId = e.target.value;
      s = C.activeCV(store);
      C.saveStore(store);
      render();
    });
    document.getElementById("btnRecheck").addEventListener("click", () => {
      store = C.loadStore();
      store.cvs = store.cvs.map(C.normalizeCV);
      s = C.activeCV(store);
      render();
    });
    const note = document.getElementById("checkerImportNote");
    const analyseText = text => {
      const parsed = C.parseCvText(text || "");
      if (!parsed) { if (note) note.textContent = "That text could not be read as a CV. Paste the full CV text and try again."; return; }
      s = C.normalizeCV(parsed);
      preview.innerHTML = C.renderCV(s); fit(); run();
      if (note) note.textContent = "Analysed locally in your browser. Imported details are best-effort — check them in the builder.";
    };
    const pasteBtn = document.getElementById("btnCheckPaste");
    if (pasteBtn) pasteBtn.addEventListener("click", () =>
      analyseText(document.getElementById("checkerPaste").value));
    const fileIn = document.getElementById("checkerFile");
    if (fileIn) fileIn.addEventListener("change", async () => {
      const f = fileIn.files[0]; if (!f) return;
      if (note) note.textContent = "Reading " + f.name + " in your browser…";
      try {
        const buf = await f.arrayBuffer();
        const text = /\.pdf$/i.test(f.name) ? await C.extractPdfText(buf)
          : await C.extractDocxText(buf);
        analyseText(text);
      } catch (e) {
        if (note) note.textContent = "That file could not be read (scanned PDFs have no text). Paste the CV text instead.";
      }
    });
    render();
    window.addEventListener("resize", fit);
  }

  const jdBtn = document.getElementById("btnCheckerJd");
  if (jdBtn && window.AbsloGlobal) jdBtn.addEventListener("click", () => {
    const jd = document.getElementById("checkerJd").value;
    const out = document.getElementById("checkerJdResults");
    if (!jd.trim()) { out.innerHTML = '<p class="hint">Paste a job description first.</p>'; return; }
    const store2 = C.loadStore(); const cv = C.normalizeCV(C.activeCV(store2));
    const r = window.AbsloGlobal.matchJobDescription(C.cvPlainText(cv), jd);
    out.innerHTML = `<p><strong>Recognised skill-term coverage: ${r.coverage === null ? "no recognised terms" : r.coverage + "%"}</strong></p>
      <p class="hint">${esc(r.note)}</p>
      <p><strong>Present:</strong> ${esc(r.present.join(", ") || "none")}</p>
      <p><strong>Missing:</strong> ${esc(r.missing.join(", ") || "none")}</p>`;
  });
})();
