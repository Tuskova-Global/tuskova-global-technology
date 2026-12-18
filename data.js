/* Form option lists and the application validator (mirrors the server rules). */
(function () {
  'use strict';
  const TG = (window.TG = window.TG || {});
  const D = (TG.D = {});

  D.DEGREES = ['High school', 'Diploma', "Bachelor's (in progress)", "Bachelor's (completed)",
    "Master's (in progress)", "Master's (completed)", 'PhD', 'Other'];
  D.TITLES = ['Mr', 'Ms', 'Mrs', 'Miss', 'Mx', 'Dr'];
  D.GENDERS = ['Female', 'Male', 'Non-binary', 'Prefer not to say'];
  D.MODES = ['Remote', 'Hybrid', 'On-site'];
  D.DURATIONS = ['1 month', '2 months', '3 months', '4 months', '5 months', '6 months'];
  D.COMPENSATIONS = ['Paid', 'Unpaid', 'One time stipend', 'Paid per task'];
  D.MAX_ACTIVE_APPS = 3; D.WINDOW_DAYS = 60;
  D.HOURS = ['Under 10 hours', '10-20 hours', '20-30 hours', '30+ hours'];
  D.HEARD = ['LinkedIn', 'Instagram', 'Friend or referral', 'College or university', 'Job board', 'Search engine', 'Other'];
  D.STATUSES = ['new', 'reviewing', 'shortlisted', 'interview', 'rejected', 'hired'];

  D.COUNTRIES = ['Afghanistan', 'Albania', 'Algeria', 'Andorra', 'Angola', 'Antigua and Barbuda', 'Argentina', 'Armenia', 'Australia', 'Austria', 'Azerbaijan',
    'Bahamas', 'Bahrain', 'Bangladesh', 'Barbados', 'Belarus', 'Belgium', 'Belize', 'Benin', 'Bhutan', 'Bolivia', 'Bosnia and Herzegovina', 'Botswana', 'Brazil', 'Brunei', 'Bulgaria', 'Burkina Faso', 'Burundi',
    'Cabo Verde', 'Cambodia', 'Cameroon', 'Canada', 'Central African Republic', 'Chad', 'Chile', 'China', 'Colombia', 'Comoros', 'Congo (DRC)', 'Congo (Republic)', 'Costa Rica', "Cote d'Ivoire", 'Croatia', 'Cuba', 'Cyprus', 'Czechia',
    'Denmark', 'Djibouti', 'Dominica', 'Dominican Republic', 'Ecuador', 'Egypt', 'El Salvador', 'Equatorial Guinea', 'Eritrea', 'Estonia', 'Eswatini', 'Ethiopia',
    'Fiji', 'Finland', 'France', 'Gabon', 'Gambia', 'Georgia', 'Germany', 'Ghana', 'Greece', 'Grenada', 'Guatemala', 'Guinea', 'Guinea-Bissau', 'Guyana',
    'Haiti', 'Honduras', 'Hungary', 'Iceland', 'India', 'Indonesia', 'Iran', 'Iraq', 'Ireland', 'Israel', 'Italy', 'Jamaica', 'Japan', 'Jordan',
    'Kazakhstan', 'Kenya', 'Kiribati', 'Kosovo', 'Kuwait', 'Kyrgyzstan', 'Laos', 'Latvia', 'Lebanon', 'Lesotho', 'Liberia', 'Libya', 'Liechtenstein', 'Lithuania', 'Luxembourg',
    'Madagascar', 'Malawi', 'Malaysia', 'Maldives', 'Mali', 'Malta', 'Marshall Islands', 'Mauritania', 'Mauritius', 'Mexico', 'Micronesia', 'Moldova', 'Monaco', 'Mongolia', 'Montenegro', 'Morocco', 'Mozambique', 'Myanmar',
    'Namibia', 'Nauru', 'Nepal', 'Netherlands', 'New Zealand', 'Nicaragua', 'Niger', 'Nigeria', 'North Korea', 'North Macedonia', 'Norway', 'Oman',
    'Pakistan', 'Palau', 'Palestine', 'Panama', 'Papua New Guinea', 'Paraguay', 'Peru', 'Philippines', 'Poland', 'Portugal', 'Qatar', 'Romania', 'Russia', 'Rwanda',
    'Saint Kitts and Nevis', 'Saint Lucia', 'Saint Vincent and the Grenadines', 'Samoa', 'San Marino', 'Sao Tome and Principe', 'Saudi Arabia', 'Senegal', 'Serbia', 'Seychelles', 'Sierra Leone', 'Singapore', 'Slovakia', 'Slovenia', 'Solomon Islands', 'Somalia', 'South Africa', 'South Korea', 'South Sudan', 'Spain', 'Sri Lanka', 'Sudan', 'Suriname', 'Sweden', 'Switzerland', 'Syria',
    'Taiwan', 'Tajikistan', 'Tanzania', 'Thailand', 'Timor-Leste', 'Togo', 'Tonga', 'Trinidad and Tobago', 'Tunisia', 'Turkiye', 'Turkmenistan', 'Tuvalu',
    'Uganda', 'Ukraine', 'United Arab Emirates', 'United Kingdom', 'United States', 'Uruguay', 'Uzbekistan', 'Vanuatu', 'Vatican City', 'Venezuela', 'Vietnam', 'Yemen', 'Zambia', 'Zimbabwe'];

  const isUrl = (s) => /^https?:\/\/[^\s]+\.[^\s]+$/i.test(s);
  const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
  D.isEmail = isEmail;

  /* step: 1 = about you, 2 = background, 3 = story; omit for all */
  D.validate = (d, step) => {
    const e = {}; const t = (k) => String(d[k] == null ? '' : d[k]).trim();
    const all = !step;
    if (all || step === 1) {
      if (!t('title')) e.title = 'Select your title.';
      if (!t('firstName')) e.firstName = 'Enter your first name.';
      if (!t('lastName')) e.lastName = 'Enter your last name.';
      if (!t('gender')) e.gender = 'Select an option.';
      if (t('phone') && !/^[0-9+()\-\s]{7,24}$/.test(t('phone'))) e.phone = 'Enter a valid phone number.';
      if (!t('country')) e.country = 'Select your country of residence.';
    }
    if (all || step === 2) {
      if (!t('degree')) e.degree = 'Select your highest degree.';
      if (!t('field')) e.field = 'Tell us your field of study.';
      if (!t('institution')) e.institution = 'Tell us your institution.';
      if (!/^\d{4}$/.test(t('gradYear')) || +t('gradYear') < 1990 || +t('gradYear') > 2040) e.gradYear = 'Enter a valid year, for example 2026.';
      if (!d.resume) e.resume = 'Upload your resume (PDF, DOC or DOCX, up to 5 MB).';
      if (!isUrl(t('linkedin')) || t('linkedin').toLowerCase().indexOf('linkedin.com') < 0) e.linkedin = 'Enter your LinkedIn profile URL, starting with https://';
      if (t('github') && (!isUrl(t('github')) || t('github').toLowerCase().indexOf('github.com') < 0)) e.github = 'Enter a valid GitHub URL, starting with https://';
      if (t('portfolio') && !isUrl(t('portfolio'))) e.portfolio = 'Enter a valid URL, starting with https://';
    }
    if (all || step === 3) {
      if (t('why').length < 50) e.why = 'Please write at least 50 characters, so we can get to know you.';
      if (t('commitments').length < 10) e.commitments = 'Tell us briefly about your other commitments.';
      if (!t('hoursPerWeek')) e.hoursPerWeek = 'Select your weekly availability.';
      if (!t('heardFrom')) e.heardFrom = 'Tell us how you heard about us.';
      if (d.hasReferral) {
        if (!t('refName')) e.refName = "Enter the referrer's name.";
        if (!isEmail(t('refEmail'))) e.refEmail = 'Enter a valid email.';
        if (!t('refRole')) e.refRole = 'Enter their role.';
        if (!t('refOrg')) e.refOrg = 'Enter their organization.';
      }
      if (d.consent !== true) e.consent = 'Please confirm to continue.';
    }
    return e;
  };
})();
