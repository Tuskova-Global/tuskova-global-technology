/* DEMO MODE ONLY: starting roles for the browser-only preview backend.
 * (The real roles are seeded by backend/Config.gs when you run setup().) */
(function () {
  'use strict';
  const TG = (window.TG = window.TG || {});
  const T = {
    'Technology': {
      doing: ['Build and ship features on real internal products', 'Write clean, tested code that goes through proper review', 'Work alongside designers and senior engineers in short delivery cycles'],
      need: ['Strong programming fundamentals and a love of problem solving', 'A GitHub profile or projects you can walk us through', 'Comfort with Git and picking up new tools quickly'],
      learn: ['Production-grade engineering practices', 'Code review, testing and release workflows', 'How modern product teams plan and ship software'] },
    'AI & Development': {
      doing: ['Prototype and evaluate AI-powered features end to end', 'Explore data, models and tooling, and document what you find', 'Turn experiments into working, demonstrable software'],
      need: ['Python fundamentals and curiosity about machine learning', 'Projects, notebooks or coursework you can show us', 'Structured thinking and clear written communication'],
      learn: ['Applied AI and LLM workflows', 'Evaluating models beyond the demo', 'Moving from notebook to product'] },
    'Design': {
      doing: ['Design interfaces and visuals for live products and campaigns', 'Turn rough ideas into clean, usable flows and assets', 'Present your work, take feedback and iterate quickly'],
      need: ['A portfolio that shows your process, not just final screens', 'Working knowledge of Figma or similar design tools', 'An eye for detail, typography and consistency'],
      learn: ['Product design in a fast-moving team', 'Design systems and handoff to engineering', 'Presenting and defending design decisions'] },
    'Marketing': {
      doing: ['Plan and publish content and campaigns across digital channels', 'Track what works and report simple, honest numbers', 'Help shape how Tuskova Global shows up online'],
      need: ['Strong writing or creative instincts', 'Familiarity with social platforms and analytics basics', 'A habit of testing ideas and learning from results'],
      learn: ['Growth and content strategy in practice', 'Analytics, SEO and campaign measurement', 'Brand building for a technology company'] },
    'Business': {
      doing: ['Research markets, competitors and opportunities', 'Support outreach, proposals and partnership conversations', 'Turn findings into clear summaries for the team'],
      need: ['An analytical mindset and structured communication', 'Comfort with spreadsheets, research tools and presentations', 'Professionalism in writing and conversation'],
      learn: ['How a technology services business wins work', 'Market research and positioning', 'Client communication and proposal writing'] },
    'Operations': {
      doing: ['Keep projects, people and processes moving smoothly', 'Coordinate schedules, documentation and follow-ups', 'Support internal programs and team communication'],
      need: ['Organised, dependable and detail-oriented', 'Clear written and verbal communication', 'Comfort with productivity tools and spreadsheets'],
      learn: ['How delivery teams are run day to day', 'Process design and project coordination', 'People operations and early-stage company building'] }
  };
  const DEFS = [
    ['Web Developer', 'Technology', 'Build fast, accessible websites and web apps people actually enjoy using.', 'Turn designs into responsive, high-performance web pages', 'Solid HTML, CSS and JavaScript'],
    ['Frontend Developer', 'Technology', 'Craft polished, responsive interfaces with modern frameworks.', 'Build reusable UI components in React or a similar framework', 'Hands-on experience with React, Vue or a comparable framework'],
    ['Backend Developer', 'Technology', 'Design the APIs and services that power our products.', 'Design and build APIs, services and data models', 'Experience with Node.js, Python or Java and databases'],
    ['AI/ML Intern', 'AI & Development', 'Put machine learning and generative AI to work in real products.', 'Build and test models, prompts and retrieval pipelines', 'Familiarity with Python, ML libraries and LLM concepts'],
    ['Research Intern', 'AI & Development', 'Investigate emerging technology and turn findings into direction for the team.', 'Run structured research on new tools, models and techniques', 'Strong research, reading and synthesis skills'],
    ['UI/UX Designer', 'Design', 'Shape products that feel effortless from the first click.', 'Run quick user research and usability checks', 'Understanding of UX principles and accessibility'],
    ['Graphic Designer', 'Design', 'Create the visual identity people remember.', 'Produce brand, social and marketing visuals', 'Command of Figma, Illustrator, Photoshop or similar'],
    ['Digital Marketing', 'Marketing', "Grow Tuskova Global's reach across digital channels.", 'Run and measure social and email campaigns', 'Basic understanding of paid and organic channels'],
    ['Content Writer', 'Marketing', 'Give the brand a clear, confident voice.', 'Write articles, web copy and social content', 'Excellent written English and an eye for editing'],
    ['SEO', 'Marketing', 'Help the right people find us, and keep finding us.', 'Research keywords and improve on-page SEO', 'Knowledge of SEO fundamentals and tools'],
    ['Business Development', 'Business', 'Open doors, build relationships and grow opportunities.', 'Identify leads and prepare outreach', 'Confident communication and a persuasive style'],
    ['Market Research', 'Business', 'Find the insights that point the business in the right direction.', 'Build competitor and industry briefs', 'Experience with surveys, desk research or data analysis'],
    ['Project Coordinator', 'Operations', 'Keep every project on track and every team in sync.', 'Maintain project plans, trackers and status updates', 'Strong organisation and follow-through'],
    ['HR & Recruitment', 'Operations', 'Help us find, welcome and grow great people.', 'Screen applications and coordinate interviews', 'Interest in people operations and hiring']
  ];
  const MODES = ['Remote', 'Remote', 'Hybrid'], DURS = ['3 months', '6 months', '2 months', '4 months', '3 months', '5 months'], COMPS = ['Paid', 'Unpaid', 'One time stipend', 'Paid per task'];
  const slugify = (s) => s.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');

  TG.seedRoles = () => DEFS.map((d, i) => {
    const t = T[d[1]]; const now = new Date().toISOString();
    return { id: 'r_' + (i + 1), slug: slugify(d[0]), title: d[0], department: d[1], summary: d[2],
      about: 'At Tuskova Global we design and build digital products from web to AI. As a ' + d[0] + ' intern you will do real work with real ownership, in a team that cares about quality and pace.',
      responsibilities: [d[3]].concat(t.doing), requirements: [d[4]].concat(t.need), learning: t.learn,
      mode: MODES[i % 3], duration: DURS[i % 6], compensation: COMPS[i % 4], status: 'active', cap: 10, batch: 1, closedReason: '',
      sortOrder: i + 1, createdAt: now, updatedAt: now };
  });

  /* a few clearly-marked example applications so the dashboard is not empty */
  TG.seedApps = (roles) => {
    const by = (slug) => roles.find((r) => r.slug === slug);
    const mk = (n, slug, name, country, degree, status, daysAgo) => {
      const r = by(slug); const d = new Date(Date.now() - daysAgo * 864e5).toISOString();
      return { ref: 'TG-26-EX' + n, createdAt: d, updatedAt: d, status: status, roleId: r.id, roleTitle: r.title, batch: 1,
        email: name.split(' ')[0].toLowerCase() + '@example.com', title: 'Mx', firstName: name.split(' ')[0], lastName: name.split(' ').slice(1).join(' '), name: name, gender: 'Prefer not to say', phone: '', country: country, city: '', degree: degree,
        field: 'Computer Science', institution: 'Example University', gradYear: '2026', linkedin: 'https://linkedin.com/in/example', github: 'https://github.com/example',
        portfolio: '', resumeName: 'example-resume.pdf', hasResume: true, why: 'Example application for the preview: I want to build real products with a fast-moving team and grow my skills.',
        commitments: 'Final-year studies, flexible schedule.', hoursPerWeek: '20-30 hours', startDate: '', heardFrom: 'LinkedIn',
        refName: '', refEmail: '', refRole: '', refOrg: '', notes: '', demo: true };
    };
    return [
      mk(1, 'web-developer', 'Aarav Sharma', 'India', "Bachelor's (in progress)", 'new', 1),
      mk(2, 'ai-ml-intern', 'Maya Okafor', 'Nigeria', "Master's (in progress)", 'reviewing', 2),
      mk(3, 'ui-ux-designer', 'Lukas Meyer', 'Germany', "Bachelor's (completed)", 'shortlisted', 4),
      mk(4, 'project-coordinator', 'Sofia Rossi', 'Italy', "Bachelor's (completed)", 'new', 1),
      mk(5, 'project-coordinator', 'Daniel Kim', 'South Korea', 'Diploma', 'new', 0)
    ];
  };
})();
