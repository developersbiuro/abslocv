/* AbsloCV education presets — reusable data, separate from UI.
   Qualification names are guidance presets only; users can always type a
   custom qualification, and the original name is preserved exactly.
   AbsloCV never converts grades/qualifications to another country's equivalent. */
(function () {
  "use strict";
  const PRESETS = {
    "United States": {
      qualifications: ["High School Diploma", "GED", "Associate Degree", "Associate of Arts",
        "Associate of Science", "Bachelor's Degree", "Bachelor of Arts", "Bachelor of Science",
        "Master's Degree", "MBA", "Doctorate", "PhD", "Professional Degree", "Certificate",
        "Diploma", "Vocational Qualification", "Other"],
      gradeHint: "GPA (e.g. 3.5) and scale (e.g. 4.0), honors if any"
    },
    "United Kingdom": {
      qualifications: ["GCSE", "IGCSE", "A-Level", "AS-Level", "BTEC", "HNC", "HND",
        "Foundation Degree", "Higher National Diploma", "Bachelor's Degree", "BA", "BSc",
        "Master's Degree", "MA", "MSc", "MRes", "MBA", "MPhil", "PhD", "NVQ",
        "Apprenticeship", "Professional Qualification", "Other"],
      gradeHint: "Grade or classification (e.g. First, 2:1, AAB)"
    },
    "Pakistan": {
      qualifications: ["Primary Education", "Middle School", "Matriculation",
        "Secondary School Certificate (SSC)", "Intermediate",
        "Higher Secondary School Certificate (HSSC)", "FA", "FSc", "ICS", "ICom", "DAE",
        "Associate Degree", "Bachelor's Degree", "BA", "BSc", "BBA", "BS", "Master's Degree",
        "MA", "MSc", "MBA", "MPhil", "MS", "PhD", "Professional Diploma", "Technical Diploma",
        "Vocational Certificate", "Other"],
      gradeHint: "Percentage, division or CGPA with scale (e.g. 3.4/4.0)"
    },
    "India": {
      qualifications: ["Class 10", "Secondary School Certificate", "Class 12",
        "Higher Secondary Certificate", "CBSE", "ICSE", "State Board", "Diploma", "ITI",
        "Polytechnic Diploma", "Bachelor's Degree", "BA", "BSc", "BCom", "BTech", "BE",
        "BBA", "Master's Degree", "MA", "MSc", "MCom", "MBA", "MTech", "MPhil", "PhD",
        "Professional Certification", "Other"],
      gradeHint: "CGPA, percentage or division"
    },
    "Europe": {
      qualifications: ["Secondary Education", "Upper Secondary Education",
        "Vocational Education", "Bachelor's Degree", "Master's Degree", "Doctorate",
        "Professional Qualification", "Other"],
      gradeHint: "Grade as awarded; add EQF level only if your institution states it"
    },
    "General": {
      qualifications: ["Primary Education", "Secondary Education",
        "Higher Secondary Education", "Vocational Qualification", "Certificate", "Diploma",
        "Associate Degree", "Bachelor's Degree", "Postgraduate Diploma", "Master's Degree",
        "Doctorate", "Professional Qualification", "Other"],
      gradeHint: "Grade exactly as awarded, with its scale"
    }
  };
  /* Map a country name to a preset key. Unverified systems fall back to
     General categories + custom entry instead of invented official names. */
  const EUROPE = ["Germany", "France", "Netherlands", "Switzerland", "Sweden", "Norway",
    "Denmark", "Spain", "Italy", "Portugal", "Poland", "Ireland", "Other European countries"];
  function presetFor(country) {
    if (PRESETS[country]) return country;
    if (EUROPE.includes(country)) return "Europe";
    return "General";
  }
  window.AbsloEducation = { PRESETS, presetFor,
    qualificationsFor: c => PRESETS[presetFor(c)].qualifications,
    gradeHintFor: c => PRESETS[presetFor(c)].gradeHint };
})();
