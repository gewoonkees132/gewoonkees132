export const projectData = {
  // -------------------------------------------------------------------------
  // CATEGORY: STRUCTURAL ENGINEERING
  // -------------------------------------------------------------------------
  'mega-highrise': {
    title: 'Highrise Timber Diagrid',
    subtitle: 'TU Delft: Most Innovative Design Award',
    year: '2017',
    image: 'images/mega-highrise_timber_Render_2.png',
    alt: 'A model of a skyscraper with a timber diagrid structural system.',
    description: 'Stiffness, not strength, governs a 169 m timber tower. As one of two structural engineers in an eight-person team, designed an LVL diagrid with CLT floors and steel tension rings, tuning the diagrid angle with RBFMOpt against Karamba3D FEA. The TU Delft reviewer who had called the height impossible in timber approved the structural system.',
    impact: [
      'Won the Stichting Hoogbouw Most Innovative Design Award, best of 15 teams',
      '70% timber by mass; concrete limited to the core, for fire safety only',
      'Reduced vortex shedding with a CFD roundness study of the tower top'
    ],
    technologies: ['Karamba3D', 'RBFMOpt', 'FEA', 'CFD', 'Grasshopper'],
    categories: ['structural'],
    metrics: { primary: '169m', secondary: 'Tower Height' },
    gallery: [
      {
        src: 'images/mega-highrise_timber_Render_2.png',
        caption: 'Global view: the 169 m diagrid tower with concrete core, CLT floors, and steel tension rings.'
      },
      {
        src: 'images/mega-highrise_timber_optimization_1.gif',
        caption: 'Optimization loop: RBFMOpt iterates diagrid angles and cross-sections against Karamba3D FEA.'
      },
      {
        src: 'images/mega-highrise_timber_beampacking and final structure.jpg',
        caption: 'Cross-sections: members sized to unity checks in the final structural layout.'
      }
    ]
  },
  'biosphere-optimization': {
    title: 'Biosphere Structural Design',
    subtitle: 'Vertico, TU Delft & Eigenraam: Structural Design',
    year: '2024',
    image: 'images/biosphere-Visualisation.png',
    alt: 'A finite element analysis visualization of a 5-meter spherical structure composed of hexagonal concrete stones.',
    description: "An unreinforced sphere of printed stones only works if every joint stays in compression. Ran a shape optimization varying wall thickness so the 5 m shell stays compressive under load while the outer surface remains round, and built the parametric model behind Eigenraam's RFEM verification. The final design was accepted, checked against hand calculations.",
    impact: [
      'Optimized wall thickness per stone: compression under load, round on the outside',
      "Fed geometry straight into Eigenraam's RFEM model, so each design iteration could be re-verified",
      'Tested the in-house printing material with SIKA to supply verified strength values'
    ],
    technologies: ['Grasshopper', 'RFEM', '3DCP', 'Material Testing', 'Shell Structures'],
    categories: ['structural', 'fabrication'],
    metrics: { primary: '5m', secondary: 'Shell Diameter' },
    gallery: [
      {
        src: 'images/biosphere-optimization_fem-analysis.jpg',
        caption: 'RFEM verification: the unreinforced shell checked by Eigenraam Engineering.'
      },
      {
        src: 'images/biosphere-optimization_variable thickness.gif',
        caption: 'Variable thickness: wall thickness varies per stone while the outer surface remains round.'
      },
      {
        src: 'images/biosphere-small scale prototype.jpg',
        caption: 'Prototype: small-scale printed stones testing the final surface finish and its bioreceptivity.'
      },
    ]
  },
        'HPA-pavilion': {
    title: 'Formwork-Free Shell Pavilion',
    subtitle: 'De Huizenprinters: Fabrication Lead',
    year: '2022',
    image: 'images/huizenprinters-pavilion_assembled-shell.gif',
    alt: 'A vault-shaped concrete pavilion assembled from printed segments, without internal formwork.',
    description: 'Summum Engineering form-found a compression-only concrete shell; turning it into printable segments was the open problem. Split the 3 m shell into eight double-curved segments with stiffening ribs integrated into the toolpath, so the thin walls would not buckle or crack while curing. The segmentation removed all single-use formwork and falsework from construction; only reusable scaffolding supported assembly.',
    impact: [
      'Produced the first non-planar 3D-printed concrete elements',
      'Removed single-use formwork and falsework by splitting the shell into 8 segments',
      'Integrated ribs into the toolpath, preventing buckling and shrinkage cracking during curing'
    ],
    technologies: ['3DCP', 'Non-Planar Printing', 'Shell Structures', 'Segmentation', 'Grasshopper'],
    categories: ['fabrication', 'structural'],
    metrics: { primary: '8', secondary: 'Double-Curved Segments' },
    gallery: [
      {
        src: 'images/huizenprinters-pavilion_assembled-shell.gif',
        caption: 'Assembled pavilion: eight printed segments form the completed compression-only shell, 3 m tall and 2.5 m wide.'
      },
      {
        src: 'images/huizenprinters-pavilion_during construction.jpg',
        caption: 'Assembly: segments placed on reusable scaffolding.'
      },
      {
        src: 'images/huizenprinters-pavilion_3D printing of elements.jpeg',
        caption: 'Printing: non-planar deposition of a shell segment, with stiffening ribs built in the same toolpath.'
      },

    ]
  },
  'floor-optimization': {
    title: 'Floorslab Optimization',
    subtitle: "TU Delft: Master's Thesis",
    year: '2020',
    image: 'images/floor-optimization_concrete-shell.webp',
    alt: 'An optimized thin-shell concrete floor.',
    description: 'A flat concrete slab carries load in bending, the least efficient way to use the material. Developed a derivative-free optimization method coupling FEA (ULS and SLS), casting constraints, and life-cycle assessment (LCA) to shape variable-thickness thin shells that work through membrane action. The optimized shells cut total environmental footprint by 60.1% to 79.8% against conventional office floors.',
    impact: [
      'Cut total environmental footprint 60.1% to 79.8% against conventional office floors',
      'Outperformed timber floor alternatives on total life-cycle assessment',
      'Verified the optimized shells in Ansys with casting constraints inside the optimization loop'
    ],
    technologies: ['Structural Optimization', 'Ansys', 'LCA', 'Grasshopper', 'Concrete Shells'],
    categories: ['structural'],
    metrics: { primary: '60-80%', secondary: 'Footprint Reduction' },
    gallery: [
            {
        src: 'images/floor-optimization_concrete-shell.webp',
        caption: 'The optimized variable-thickness shell floor, verified in Ansys.'
      },
      {
        src: 'images/floor-optimization_concrete-overall co2 emissions per flooring system in shadow cost.jpg',
        caption: 'LCA results: CO2 emissions compared across floor systems in shadow cost.'
      },
      {
        src: 'images/floor-optimization_concrete-overall emissions of flooring system in shadow cost.jpg',
        caption: 'Environmental impact: overall shadow-cost emissions per floor system.'
      },
            {
        src: 'images/floor-optimization_concrete-shell final shadow cost.jpg ',
        caption: 'Result: total shadow cost of the proposed shell floor against conventional systems.'
      },
    ]
  },
  'lca-tipping-point': {
    title: 'LCA Tipping Point: Print or Cast',
    subtitle: 'Vertico: Life-Cycle Assessment',
    year: '2026',
    image: 'images/lca-tipping-point_cover.png',
    alt: 'A line chart: the impact of an element printed in the old mortar falls from 581% of cast concrete to the cast level once the design saves 83% of the material. Other mortars are blurred.',
    description: "Per m3, printing mortar carries far more impact than cast concrete, so a printed element is only the sustainable choice if its geometry saves enough material. Compared the EPD of Vertico's old printing mortar with a cast C20/25 sector EPD on shadow cost and carbon, after putting both on the same unit, system boundary, and indicator set. The old mortar had to save 83% of the material to reach the tipping point, which made the mortar itself the bigger lever, ahead of geometry.",
    impact: [
      'Set a material budget for design: at most 172 L of the old mortar per m3 of cast concrete replaced',
      'Found five places where the EPDs could not be compared as published, and corrected or bounded each',
      'Changed 10 assumptions one at a time; the tipping point stayed between 71% and 84%'
    ],
    technologies: ['LCA', 'EPD (EN 15804+A2)', 'Shadow Cost (MKI)', 'Sensitivity Analysis', 'Data Visualization'],
    categories: ['structural'],
    metrics: { primary: '83%', secondary: 'Tipping-Point Material Saving' },
    gallery: [
      {
        src: 'images/lca-tipping-point_tipping-point.png',
        caption: 'Tipping point: printed like for like, the old mortar has 581% of the shadow cost of cast C20/25; the design must save 83% of the material to match it. Other mortars blurred.'
      },
      {
        src: 'images/lca-tipping-point_per-m3.png',
        caption: 'Per m3: 5.8 times the shadow cost of cast concrete, 89% of it fossil carbon, which leaves a budget of 172 L of mortar per m3 replaced.'
      },
      {
        src: 'images/lca-tipping-point_all-categories.png',
        caption: 'All 18 impact categories: the old mortar is 4 to 9 times cast concrete in most, and hundreds of times in ozone depletion and freshwater eutrophication, yet those add cents; fossil carbon is €110 of the €124 per m3.'
      },
      {
        src: 'images/lca-tipping-point_reading-epds.png',
        caption: 'Reading the EPDs: the five mismatches between the two documents, and how each was handled.'
      },
      {
        src: 'images/lca-tipping-point_sensitivity.png',
        caption: 'Sensitivity: of the ten assumptions, only the concrete strength class moves the tipping point far, to 71% against C45/55.'
      },
      {
        src: 'images/lca-tipping-point_two-levers.png',
        caption: 'Decision: two levers. A mortar with half the impact still needs a 66% saving; at 80% lower, 14% is enough.'
      }
    ]
  },
'zaha-hadid-aevum': {
    title: 'Aevum Pavilion',
    subtitle: 'Vertico, ZHA & EOC: Structural Fabrication',
    year: '2024',
    image: 'images/zaha-hadid-aevum.jpg',
    alt: 'A printed concrete corner node with internal voids for post-tensioning ducts.',
    description: "The Aevum pavilion of Zaha Hadid Architects (ZHA) is held together by post-tensioning, and the structural input of Eckersley O'Callaghan (EOC) existed only as 2D drawings. Translated those drawings into 3D duct geometry and machine toolpaths, resolving the corner nodes where two ducts cross inside a single printed element. EOC approved the geometry.",
    impact: [
      'Resolved duct crossings in every corner node; one node carried three ducts',
      'Used non-planar, variable layer-height slicing to keep ducts aligned without supports',
      'Reached on-site fabrication three weeks after the 2D structural concept'
    ],
    technologies: ['Post-Tensioning', '3DCP', 'Non-Planar Slicing', '6-Axis Robotics', 'Grasshopper'],
    categories: ['structural', 'fabrication'],
    metrics: { primary: '3 Weeks', secondary: 'Concept to Fabrication' },
    gallery: [
      {
        src: 'images/zaha-hadid-aevum_corner-detail.gif',
        caption: 'Robotic fabrication: 6-axis printing of a corner node, with internal voids for the post-tensioning ducts.'
      },
      {
        src: 'images/zaha-hadid-aevum during construction.jpeg',
        caption: 'On-site assembly: printed elements positioned before post-tensioning.'
      },
      {
        src: 'images/zaha-hadid-aevum during construction 2.jpeg',
        caption: 'Load transfer: corner nodes carry the post-tensioning forces that keep the concrete in compression.'
      },
            {
        src: 'images/zaha-hadid-aevum.jpg',
        caption: 'Completed pavilion: Aevum at Milan Design Week 2024.'
      }
    ]
  },
  // -------------------------------------------------------------------------
  // CATEGORY: SOFTWARE & TOOLS
  // -------------------------------------------------------------------------
  'print-board': {
    title: 'Print Board: AI-built Print Review',
    subtitle: 'Vertico: Deterministic Data Analysis',
    year: '2026',
    url: 'https://print-board.keesdekiter.workers.dev/',
    image: 'images/print-board_cover.webp',
    alt: "The Print board screen on example data: a strip of seven prints from 15 October 2026 over nine tiles. Pump pressure passes, extrusion temperature and evaporation rate are at risk, and ambient humidity is over its limit.",
    description: 'A 3D concrete printer logs 29 columns every second, and 25 log files held about 300,000 rows. That is too many for a person to read and too many for a language model to calculate on reliably. Directed AI agents to build a deterministic review tool instead. Its tested modules cut the logs into prints, derive the key values, judge each against limits the engineer sets, and find outliers and related values. The resulting summary is small enough for a person, or a language model, to read and reason about.',
    impact: [
      'Cut a print review from hours in Excel to minutes; the team uses it as its print dashboard',
      'Finds outlier prints and days by quartiles, with no limit set, and shows which values moved together',
      'Checked by 285 tests; an agent that built none of it recalculated the numbers from the raw logs with its own script'
    ],
    technologies: ['Claude Code', 'JavaScript', 'Statistics', 'Data Visualization', 'Cloudflare Workers'],
    categories: ['software', 'ai'],
    metrics: { primary: '300,000', secondary: 'Log Rows Reviewed' },
    gallery: [
      {
        src: 'images/print-board_technology.gif',
        caption: "AI agents built Print board's analysis as plain, tested modules. On the public example data the modules cut 23 MB of printer logs into prints, measure them, judge them against limits, and find outliers, with the same result every time."
      },
      {
        src: 'images/print-board_workflow.gif',
        caption: "Print board's own code turns 10 days of example logs (23.1 MB, 164,184 rows) into a 17 KB summary: verdicts, outliers, related values. A language model can read the summary in one go, and every number in it comes from the tool."
      },
      {
        src: 'images/print-board_value.gif',
        caption: "A real session: Claude reads Print board's 17 KB summary of 10 days of printing instead of the 23 MB of rows. It finds that on 15 October the pump ran slower and four values moved with it, checks every number, and Print board shows the same."
      }
    ]
  },
  'vasecreator-codesign': {
    title: 'Vasecreator: AI Co-design',
    subtitle: 'Independent Project: MCP Server, Live Preview',
    year: '2026',
    repo: 'https://github.com/gewoonkees132/Vasecreator',
    image: 'images/vasecreator-codesign_cover.webp',
    alt: "A knitted square clay planter in the Vasecreator app, with a History of AI steps and a person's step. Beside it are the person's request and Claude's tool call change_design, which sets the pattern to Knit.",
    description: "Parametric design tools assume one person at the controls. Built an MCP server so an AI agent can design a clay pot together with that person. The server offers seven tools over HTTP on a Cloudflare Worker and keeps one room per pot, with a WebSocket so the browser shows each change as it is made. Every answer returns the corrections and print warnings, so the agent fixes its own work. Each author can take back their own changes without touching the other's.",
    impact: [
      'Answers both the 2025 and the 2026 protocol revisions with its seven MCP tools',
      'Holds each pot in its own SQLite-backed room, where every step records who made it',
      'Stores nothing about the person; a 20-check script tests the running server end to end'
    ],
    technologies: ['MCP', 'Cloudflare Workers', 'Durable Objects', 'WebSocket', 'JavaScript'],
    categories: ['software', 'ai'],
    metrics: { primary: '7', secondary: 'MCP Tools' },
    gallery: [
      {
        src: 'images/vasecreator-codesign_workflow.gif',
        caption: "A real session, replayed: a person asks Claude for a square planter, Claude designs it with the Vasecreator tools, and the pot changes live in the person's browser. The person drags the knit down; Claude reads that change and sees the real 3D view."
      },
      {
        src: 'images/vasecreator-codesign_technology.gif',
        caption: "How an AI agent reaches a live design: one real change_design call goes over MCP to a Cloudflare Worker, then to the pot's room, then to the person's browser. A correction and two warnings come back."
      },
      {
        src: 'images/vasecreator-codesign_value.gif',
        caption: "One sentence to a printable pot: Vasecreator warns that the rim would print badly, and Claude fixes it. The person changes the height, and Claude's undo takes back only its own step. The Print step shows the pot fits the bed."
      }
    ]
  },
  'agentic-mesh-audit': {
    title: 'Agentic Mesh Audit',
    subtitle: 'Vertico: Agentic Tooling',
    year: '2026',
    image: 'images/agentic-mesh-audit_issue-5.png',
    alt: 'A GitHub issue titled "Inverted (inside-out) link meshes - flipped normals render grey/back-faced", authored by the AI agent, showing the matplotlib audit render and the affected-link table.',
    description: "A robot-simulation library accretes models faster than anyone re-checks them, and one arm in Vertico's Robosim rendered gray and inside-out from a flipped-normal mesh. Set Opus 4.8 to run the audit end to end and in parallel, exporting each arm from Rhino over MCP. It caught the reported defect and a second, unreported one on a KUKA arm, and filed each as a GitHub issue.",
    impact: [
      'Confirmed both defects, on KUKA and ABB arms, with two geometry metrics',
      'Audited all ten arms in parallel in 45 minutes, not days',
      'Traced the root cause to the C# loader and filed two scoped issues'
    ],
    technologies: ['Opus 4.8', 'Rhino MCP', 'rhino3dm', 'matplotlib', 'Mesh Analysis'],
    categories: ['software', 'ai'],
    metrics: { primary: '2', secondary: 'Issues Filed' },
    gallery: [
      {
        src: 'images/agentic-mesh-audit_issue-5.png',
        caption: 'Autonomous output: GitHub issue #5 as the AI agent wrote it, with the root cause, the two affected links, and acceptance criteria, ready for a human to triage.'
      },
      {
        src: 'images/agentic-mesh-audit_face-orientation.png',
        caption: "Audit output: the agent's matplotlib face-orientation map of the ABB IRB 6720. Each link is shaded by its outward-facing fraction, and sublayer 1 (36% outward) is flagged as inside-out."
      }
    ]
  },
  'ifc-sql': {
    title: 'ifc-sql: Ask Your Building Models',
    subtitle: 'Open Source: Data Pipeline & MCP Server',
    year: '2026',
    url: 'https://gewoonkees132.github.io/Ifc_Sql_Mcp/',
    repo: 'https://github.com/gewoonkees132/Ifc_Sql_Mcp',
    image: 'images/ifc-sql_cover.webp',
    alt: 'The 3D Duplex Apartment model in the ifc-sql viewer, its external walls lit by type: brick in orange, concrete foundations in blue, a party wall in green.',
    description: "Revit's IFC exports are valid but awkward to query: one building arrives in three unit systems, quantities hide in parameters, and unset values are placeholders that look like data. Built a pipeline that loads the exports into a normalized PostgreSQL database, measures those defects with 45 data-quality rules, and gives Claude a read-only MCP server: tested SQL tools for the common questions and guarded SQL for the rest. Asked in plain language, Claude found all 14 doors, lit them in 3D, and exported a door schedule to Excel.",
    impact: [
      'Normalized four exports declaring meters, feet, and millimeters into 14 tables and 8 views, all in m, m2, and m3',
      'Recorded 58,274 findings on the four models, from placeholders to missing fire ratings and rooms counted twice',
      'Kept Claude read-only behind four separately tested layers, in a suite of 1,650 tests at 100% branch coverage'
    ],
    technologies: ['PostgreSQL', 'Python', 'MCP', 'IfcOpenShell', 'Three.js'],
    categories: ['software', 'ai'],
    metrics: { primary: '58,274', secondary: 'Data-Quality Findings' },
    gallery: [
      {
        src: 'images/ifc-sql_door-schedule.gif',
        caption: 'A real Claude Code session, replayed from its transcript: asked for all doors, Claude finds the 14 and the viewer lights them; asked for a schedule, it exports one to Excel. Model: Duplex Apartment, buildingSMART, CC BY 4.0.'
      },
      {
        src: 'images/ifc-sql_all-doors.webp',
        caption: '"Can you show me all doors in the model?" Claude lists the models, finds all 14 doors in the architectural one, and notes that the MEP, electrical, and plumbing models have none.'
      },
      {
        src: 'images/ifc-sql_door-schedule-excel.webp',
        caption: '"Can you export a schedule for these doors to Excel?" One row per door, from mark, level, and type to sizes, swing, and interior or exterior, plus a summary by type. Claude left Fire Rating blank: the model holds only a placeholder.'
      },
      {
        src: 'images/ifc-sql_rooms-counted-twice.webp',
        caption: 'Rooms counted twice: 21 of the 42 spaces are MEP spaces covering a room again, and the database links each copy to the room it repeats.'
      },
      {
        src: 'images/ifc-sql_sql-query.webp',
        caption: 'How it was answered: the read-only SQL behind "Which walls are external, by type?", next to the 23 walls it found.'
      },
      {
        src: 'images/ifc-sql_delete-refused.webp',
        caption: 'Read-only by design: a DELETE is refused before it reaches the database, so nothing is lit.'
      },
      {
        src: 'images/ifc-sql_nine-questions.gif',
        caption: 'All nine demo questions, from what is loaded to takeoffs, missing fire ratings, and everything stored about one wall.'
      }
    ]
  },
  'dc2026-guide': {
    title: 'DC2026 Attendee Guide',
    subtitle: 'Vertico: Unofficial Conference App',
    year: '2026',
    url: 'https://verticosoftware.github.io/dc2026-guide/',
    image: 'images/dc2026-guide_overview.webp',
    alt: 'Three phone screens of the DC2026 guide: the Now view flagging a clash between two starred talks, a search of the conference program for "robot" with ten matches, and a person page with a to-meet button and where to find them.',
    description: 'Digital Concrete 2026 in Nanjing, where the community advancing concrete through digital technology meets, packed 20 parallel sessions, 225 talks, and 36 posters into four days for 500+ attendees. Yet it had no official planning app: days went into planning and walking from room to room. Built an unofficial guide giving PhD students one searchable place for the conference program and its 372 people: a schedule that flags clashes, every room now and next, and where to find each researcher worth meeting.',
    impact: [
      'One page holds 225 talks, 36 posters, and 372 people, searchable by title, name, or affiliation',
      'Starred talks form a personal schedule that flags clashes and counts down to the next talk',
      'Person pages list talks, chairs, and committee roles, with a to-meet list for between sessions'
    ],
    technologies: ['Python', 'JavaScript', 'HTML/CSS', 'Offline-First', 'UX Design'],
    categories: ['software'],
    metrics: { primary: '261', secondary: 'Talks & Posters Searchable' },
    gallery: [
      {
        src: 'images/dc2026-guide_overview.webp',
        caption: 'The guide: what is on now, the searchable conference program, and who to meet, in one app on the phone.'
      },
      {
        src: 'images/dc2026-guide_now.webp',
        caption: 'Now: at 14:50 on day one, two starred talks clash, so the guide asks to choose one and counts down to the next starred talk.'
      },
      {
        src: 'images/dc2026-guide_rooms.webp',
        caption: 'Rooms now and next: all five parallel rooms at a glance, starred talks marked, room names in Chinese as on the venue signs.'
      },
      {
        src: 'images/dc2026-guide_search.webp',
        caption: 'Search: "robot" finds 10 talks across the four days, counted per day, each with its session, room, and floor.'
      },
      {
        src: 'images/dc2026-guide_talk.webp',
        caption: 'Talk: star it, keep a note, show staff the room name in Chinese, or look the speaker up on LinkedIn and Google Scholar.'
      },
      {
        src: 'images/dc2026-guide_person.webp',
        caption: 'Person: a to-meet list, a private note, and where to find them, from the PhD course to their own talk.'
      }
    ]
  },
  'vertico-slicer': {
    title: 'Vertico Slicer Plugin',
    subtitle: 'Vertico: Software Development',
    year: '2021-present',
    image: 'images/vertico-slicer_toolpath-simulation.gif',
    alt: 'A Grasshopper interface visualizing simultaneous toolpaths for multiple non-planar geometries.',
    description: "Off-the-shelf slicers produce planar 3-axis toolpaths and choke on robot-scale instruction counts. Led development of Vertico's C# slicer for gantry, ABB, and KUKA systems, including an analytical OPW inverse-kinematics solver that simulates non-planar toolpaths of 65,000+ instructions in real time inside Rhino, where conventional tools crash. Now used by 40+ companies worldwide.",
    impact: [
      'Slices a project of 300+ prints in under 8 hours, where ABB RobotStudio or the Robots plugin for Grasshopper need about 10 minutes per print, 50+ hours in total',
      'Runs up to 32 slicing jobs in parallel on production batches',
      'Generates RAPID, KRL, and G-code directly, replacing ABB RobotStudio in the workflow'
    ],
    technologies: ['C#', 'Grasshopper', 'Inverse Kinematics (OPW)', 'RAPID (ABB)', 'KRL (KUKA)'],
    categories: ['software', 'fabrication'],
    metrics: { primary: '40+', secondary: 'Companies Using It' }
  },
  'vasecreator-web-platform': {
    title: 'Vasecreator Web App',
    subtitle: 'Independent Project: Web App',
    year: '2025',
    url: 'https://vasecreator.com/',
    image: 'images/vasecreator-web-platform_ui-render.gif',
    alt: 'The user interface of a web-based parametric design tool displaying a generated 3D vase geometry.',
    description: 'Most people with a 3D printer download models instead of designing them; CAD is the barrier. Built a free browser tool that generates printable vases: an HTML/JavaScript site with a custom geometry engine, Three.js for rendering only, and no backend, exporting watertight STL files. Used by 5,500 people this year, ranking top 3 on Google for six vase-design search terms.',
    impact: [
      '5,500 users this year, with 4,000 clicks arriving from Google search',
      "Ranks in Google's top 3 for six vase-design search terms",
      'Runs fully in the browser, including on mid-range phones'
    ],
    technologies: ['JavaScript', 'Three.js', 'Procedural Geometry', 'HTML/CSS', 'SEO'],
    categories: ['software', 'web'],
    metrics: { primary: '5,500', secondary: 'Users This Year' }
  },
  // -------------------------------------------------------------------------
  // CATEGORY: WEB DESIGN & BRANDING
  // -------------------------------------------------------------------------
  'bl-sprinkler-inspecties': {
    title: 'B&L Sprinkler Inspecties',
    subtitle: 'B&L Duikbedrijf Zuid: Brand & Website',
    year: '2018-2026',
    url: 'https://sprinklertankinspectie.com/',
    image: 'images/bl-sprinkler_desktop.webp',
    alt: 'The B&L Sprinkler Inspecties homepage: the B&L logo in the header above a navy hero with the tagline and a free-quote button.',
    description: "A diving company earned its living from project-based underwater work, while sprinkler tanks must be inspected under TB67B every five years. Created the B&L Sprinkler Inspecties brand, logo, and first Wix site to win that recurring work, then rebuilt it as a hand-written static site with 20 search-focused pages. Over five years, inspections grew to more than half of the company's revenue.",
    impact: [
      'Shifted 50%+ of company revenue to sprinkler tank inspections',
      'Won recurring work: each inspected tank returns on a five-year cycle',
      'Designed the brand and logo; rebuilt the Wix site as 20 hand-written pages'
    ],
    technologies: ['Brand Identity', 'Logo Design', 'Wix', 'HTML/CSS/JavaScript', 'Local SEO'],
    categories: ['web'],
    metrics: { primary: '50%+', secondary: 'Revenue from Inspections' },
    gallery: [
      {
        src: 'images/bl-sprinkler_desktop.webp',
        caption: 'Homepage: the B&L brand in navy and blue, leading straight to a free quote or the services.'
      },
      {
        src: 'images/bl-sprinkler_logo.jpg',
        caption: 'Brand: the B&L Sprinkler Inspecties logo, designed with the first Wix site.'
      },
      {
        src: 'images/bl-sprinkler_services.webp',
        caption: 'Five numbered services, each with its own page written around what clients search for.'
      },
      {
        src: 'images/bl-sprinkler_knowledge.webp',
        caption: 'TB67B: the inspection regime explained in plain Dutch, one of the knowledge pages that bring in search traffic.'
      },
      {
        src: 'images/bl-sprinkler_mobile.webp',
        caption: 'Mobile: call and WhatsApp buttons stay within reach on every page.'
      }
    ]
  },
  'l2-photography': {
    title: 'L2. Photography',
    subtitle: 'Independent Project: Brand & Website',
    year: '2026',
    url: 'https://l2fotografie.nl/',
    image: 'images/l2-photography_desktop.webp',
    alt: 'The L2. Photography website: photographs arranged on a pannable plane, with the L2. logo and collection navigation.',
    description: "A photography portfolio is usually a grid you scroll past; this brand asks the viewer to slow down. Built L2. Photography around one line, 'Look twice.': name, logo, and a blue-on-field palette in the spirit of Munich '72, then a vanilla-JavaScript site where 121 photographs sit on a hand-arranged plane you pan through, each coming into focus as you reach it.",
    impact: [
      "Designed the identity end to end: name, 'Look twice.' line, logo, and palette",
      'Six collections hold the 121 photographs, laid out on an 88 px module grid',
      'No framework: hand-written HTML, CSS, and JavaScript, served as WebP via GitHub Pages and Cloudflare'
    ],
    technologies: ['Brand Identity', 'Art Direction', 'JavaScript', 'HTML/CSS', 'Cloudflare'],
    categories: ['web'],
    metrics: { primary: '121', secondary: 'Photographs Arranged' },
    gallery: [
      {
        src: 'images/l2-photography_desktop.webp',
        caption: 'Opening view: photographs hand-arranged on a pannable plane, with the L2. logo and collections.'
      },
      {
        src: 'images/l2-photography_focus.webp',
        caption: 'Focus: the photograph you reach sharpens, and its name opens a plate with the common and Latin names.'
      },
      {
        src: 'images/l2-photography_collection.webp',
        caption: 'Architecture: one of six collections, each with its own hand-made arrangement.'
      },
      {
        src: 'images/l2-photography_rates.webp',
        caption: 'Rates: shoot and print pricing in a panel that opens from a single pill.'
      },
      {
        src: 'images/l2-photography_mobile.webp',
        caption: 'Mobile: a separate single-column edition that scrolls one collection at a time, chosen from a corner menu.'
      }
    ]
  },
  'burnout-help': {
    title: 'Burnout Help',
    subtitle: 'Fysio Jaap: Brand, Website & SEO',
    year: '2025-2026',
    url: 'https://burnout-help.nl/',
    image: 'images/burnout-help_desktop.webp',
    alt: 'The Burnout Help homepage: an illustrated avatar and the Burnout Help name in the sidebar, the headline "Voel je je overspannen?" on warm cream, a Start zelfreflectie button, and a practice summary panel.',
    description: 'About one in five Dutch employees reports burnout complaints, yet many cannot get professional help: mental-health waiting times exceed their norms, and basic insurance does not cover burnout treatment. Created the Burnout Help brand and a hand-written site for psychosomatic physiotherapist Jaap Leemeijer, built around a free self-reflection and 27 free recovery exercises. Grew it to 82 indexed pages in under a year, marked up with medical structured data and backed by 200+ cited research sources.',
    impact: [
      'A three-question self-reflection matches visitors to one of five burnout patterns, answers kept in the browser',
      'Exercises in five themes, each with steps, reflection questions, and cited research',
      'Schema.org medical and author markup covers the whole site'
    ],
    technologies: ['Brand Identity', 'HTML/CSS/JavaScript', 'Content SEO', 'Structured Data', 'Cloudflare Pages'],
    categories: ['web'],
    metrics: { primary: '27', secondary: 'Free Recovery Exercises' },
    gallery: [
      {
        src: 'images/burnout-help_desktop.webp',
        caption: 'Homepage: forest green on warm cream, with the free self-reflection one click from the headline and the BIG registration in the practice panel.'
      },
      {
        src: 'images/burnout-help_mobile.webp',
        caption: 'Self-reflection on mobile: three questions, each answered by tapping the sentence you recognize first.'
      },
      {
        src: 'images/burnout-help_inzichten.webp',
        caption: 'Result: the answers point to one of five burnout patterns, summarized back to the visitor, with three exercises to start with.'
      },
      {
        src: 'images/burnout-help_oefeningen.webp',
        caption: 'Knowledge base: 27 free exercises in five themes, each tagged by depth and duration.'
      },
      {
        src: 'images/burnout-help_artikel.webp',
        caption: 'Pillar article: author, BIG registration, NHG guideline, and update date sit above the fold, for readers and search engines alike.'
      }
    ]
  },
  'evapmargin': {
    title: 'EvapMargin',
    subtitle: 'Vertico: Interactive Engineering Tools',
    year: '2026',
    url: 'https://evapmargin.pages.dev/',
    image: 'images/evapmargin_desktop.webp',
    alt: 'The EvapMargin ACI 305 tool: print-condition controls in the sidebar beside a four-panel nomograph whose blue construction line ends at 0.613 kg/m2/h, marked Shrinkage risk.',
    description: 'An evaporation equation returns a single number and hides the relationships behind it: which input drives the result, and how far conditions can drift before a printed layer is at risk. Built EvapMargin for Vertico to make those relationships visible, turning the ACI 305 equation and a water-loss model into interactive nomographs where one line carries each input through the calculation. Dashed lines mark the value at which each input changes the verdict, so the way back under the threshold can be read off the chart.',
    impact: [
      'Rebuilt the ACI 305 paper chart as a live nomograph that redraws as each input changes',
      'Drew a five-step mass-transfer model as five linked panels, ending in the longest safe layer cycle',
      'Explained both in six-chapter guides: every symbol, each model step, and the limits of accuracy'
    ],
    technologies: ['Information Design', 'Nomography', 'JavaScript', 'SVG', 'ACI 305R'],
    categories: ['software', 'fabrication', 'web'],
    metrics: { primary: '2', secondary: 'Equations Made Visual' },
    gallery: [
      {
        src: 'images/evapmargin_desktop.webp',
        caption: 'ACI 305 tool: the line through the four inputs ends at 0.613 kg/m2/h, and the dashed lines mark where each input would change the verdict.'
      },
      {
        src: 'images/evapmargin_water-loss.webp',
        caption: 'Water-loss tool: five linked panels end in the layer cycle; here the bond threshold is reached after 2.9 minutes.'
      },
      {
        src: 'images/evapmargin_background.webp',
        caption: 'Background: the physics in one diagram, the same air acting on cast concrete and on a printed wall.'
      },
      {
        src: 'images/evapmargin_model.webp',
        caption: 'The model: the equation behind the chart, with every symbol and unit spelled out.'
      },
      {
        src: 'images/evapmargin_mobile.webp',
        caption: 'Mobile: the full nomograph at phone width, with the reading and the controls kept in a bar at the bottom.'
      }
    ]
  },

  // -------------------------------------------------------------------------
  // CATEGORY: SOFTWARE & TOOLS (continued)
  // -------------------------------------------------------------------------
  'earthy-vault': {
    title: 'Earthy Vault Optimization',
    subtitle: 'TU Delft: Humanitarian Design',
    year: '2019',
    image: 'images/earthy-vault.png',
    alt: 'A compression test of an adobe brick reinforced with straw.',
    description: "Shelter at the Zaatari refugee camp must be built from what is on site: earth, straw, and the residents' own labor. Tested straw-reinforced adobe to 3.24 MPa in compression, fed the measured values into a form-found ribbed vault using dynamic relaxation, and optimized the design across span, mass, and usable height. The result was documented as an illustrated booklet for local construction.",
    impact: [
      "Used the adobe's measured compressive strength, 3.24 MPa, as the FEA input",
      'Form-found the ribbed vault with dynamic relaxation and optimized it in Grasshopper',
      'Produced a step-by-step assembly booklet for construction by camp residents'
    ],
    technologies: ['Material Testing', 'Dynamic Relaxation', 'FEA', 'Multi-Objective Optimization', 'Grasshopper'],
    categories: ['structural'],
    metrics: { primary: '3.24 MPa', secondary: 'Adobe Strength' },
    gallery: [
            {
        src: 'images/compression-testing-earthy-vault.webp',
        caption: 'Compression test of the straw-reinforced adobe bricks.'
      },
      {
        src: 'images/earthy-vault-grasshopper script of computational optimization.jpg',
        caption: 'Optimization: Grasshopper script balancing span, mass, and usable height of the vault.'
      },

  ]
  },
  'vertico-hub-platform': {
    title: 'SaaS Licensing Infrastructure',
    subtitle: 'Vertico: Cloud Architecture',
    year: '2025',
    image: 'images/vertico-hub-platform_dashboard.jpg',
    alt: 'A web-based dashboard interface for managing software licenses and user subscriptions.',
    description: 'Desktop Grasshopper plugins generate no recurring revenue without license infrastructure behind them. Built that system solo: a REST API on Google Cloud Run that validates each Rhino/Grasshopper session against a Firestore database, with a web dashboard where administrators issue or revoke licenses and users manage their own. In production since September 2025, serving 7 licensed companies and about 25 users.',
    impact: [
      'Validates every Grasshopper session through the Cloud Run API',
      'Sales issue licenses from the dashboard; customers activate instantly, with no manual key handling'
    ],
    technologies: ['Google Cloud Run', 'REST API', 'C#', 'JavaScript', 'Grasshopper'],
    categories: ['software'],
    metrics: { primary: '7', secondary: 'Licensed Companies' }
  },
  'optimized-foundation': {
    title: 'Automated Foundation Configurator',
    subtitle: 'Vertico: Industrial R&D',
    year: '2023',
    image: 'images/optimized-foundation_ribbed-structure.jpg',
    alt: 'A topologically optimized, rib-stiffened 3D-printed concrete foundation block.',
    description: 'Every controller cabinet along an ERTMS railway line needs a concrete foundation, and casting makes them one-size-fits-all. Built a pipeline that takes load inputs from a web form, generates load-specific ribbed geometry, and writes the ABB RAPID print code with no engineer in between. The printed prototype used 70% less concrete than its cast equivalent.',
    impact: [
      'Cut concrete use 70% against the standard cast foundation',
      'Generates ABB RAPID code directly from web-form load inputs',
      'Reached TRL 5 with a printed working prototype'
    ],
    technologies: ['Structural Optimization', '3DCP', 'RAPID (ABB)', 'Web Configurator', 'Grasshopper'],
    categories: ['software', 'fabrication', 'structural'],
    metrics: { primary: '70%', secondary: 'Material Reduction' }
  },
  'parametric-bench-configurator': {
    title: 'Parametric Bench Configurator',
    subtitle: 'Vertico: Mass Customization',
    year: '2023',
    image: 'images/parametric-bench-configurator_curved-seating.jpg',
    alt: 'A customizable 3D-printed concrete bench with a ribbed texture and organic curves.',
    description: 'A custom concrete bench normally needs its own engineering pass before it can be printed. Built a demonstrator pipeline where a web front end drives a Grasshopper model that applies the fabrication constraints and outputs print files directly, so a structurally sound custom design needs no engineer per iteration. Seven demonstrator benches were printed from it.',
    impact: [
      'Printed 7 benches straight from configurator output',
      'Encoded fabrication constraints into the model, so every configuration stays printable',
      'Prints each bench geometry directly, with no mold and no per-design tooling'
    ],
    technologies: ['Grasshopper', 'Web Configurator', '3DCP', 'Parametric Design', 'Mass Customization'],
    categories: ['software', 'fabrication'],
    metrics: { primary: '7', secondary: 'Demonstrator Benches' }
  },

  // -------------------------------------------------------------------------
  // CATEGORY: DIGITAL FABRICATION
  // -------------------------------------------------------------------------
  'printed-formwork': {
    title: '3D-Printed Formwork',
    subtitle: 'Vertico & University of Liverpool: Lost Formwork',
    year: '2021',
    image: 'images/printed-formwork_concrete-rebar.webp',
    alt: 'A concrete column with internal steel reinforcement, cast within a printed shell.',
    description: 'Reinforcing printed concrete is the field\'s open problem. For a University of Liverpool research project, printed shells served as permanent lost formwork: rebar cage inside, conventional concrete cast in. Printing, casting, and reinforcement ran at Vertico; compression testing at TU Eindhoven confirmed the hybrid column works.',
    impact: [
      'Interface between printed shell and cast core never cracked under compression testing',
      'Column outperformed the PhD researcher\'s calculated capacity; the printed shell carries load',
      'Outer 2 cm doubles as rebar cover, so the printed formwork adds no material'
    ],
    technologies: ['3DCP', 'Lost Formwork', 'Reinforced Concrete', 'Structural Testing', 'Concrete Casting'],
    categories: ['fabrication'],
    metrics: { primary: '2 cm', secondary: 'Cover as Formwork' }
  },
  'design-by-testing': {
    title: 'Design-by-Testing Bench',
    subtitle: 'Vertico for Kiki & Joost: Singer Laren',
    year: '2021',
    image: 'images/design-by-testing_load-test.webp',
    alt: 'A concrete bench undergoing a physical load test with over 1,000 kg of weight.',
    description: "Kiki & Joost's bench had no precedent to calculate from, so proof came from testing instead. Translated the artistic intent into a printable, compression-led structure, then validated it by manually loading the prototype with a tonne of material. The bench now sits in Singer Laren's permanent collection.",
    impact: [
      'Bench carried a 1,000 kg test load without reinforcement',
      'Rebar added only for exceptional cases, such as lifting the bench from one side',
      "Part of the Singer Laren museum's permanent collection"
    ],
    technologies: ['3DCP', 'Load Testing', 'Compression Structures', 'Design Engineering', 'Design by Testing'],
    categories: ['fabrication', 'structural'],
    metrics: { primary: '1,000 kg', secondary: 'Test Load' }
  },
  'disassemblable-beam': {
    title: 'Disassemblable Beam',
    subtitle: 'Vertico: Circular Construction',
    year: '2022',
    image: 'images/disassemblable-beam_interlocking-segments.webp',
    alt: 'A post-tensioned beam assembled from interlocking printed segments.',
    description: 'Concrete gets demolished, not disassembled, because monolithic casting allows nothing else. This 2.5-meter prototype splits a post-tensioned beam into five interlocking printed segments with double-curved dry joints, the curvature on both faces achieved by printing onto printed supports. The beam was assembled, post-tensioned, load-tested, and shown at Dutch Design Week 2024.',
    impact: [
      'First post-tensioned beam assembled from separate interlocking printed segments',
      'Double-curved joints on both faces, from printing onto printed supports',
      'Load-tested prototype exhibited at Dutch Design Week 2024'
    ],
    technologies: ['3DCP', 'Post-Tensioning', 'Dry Joints', 'Non-Planar Printing', 'Circular Construction'],
    categories: ['fabrication', 'structural'],
    metrics: { primary: '2.5 m', secondary: 'Prototype Length' }
  },
  'hexastone-pavilion': {
    title: 'Hexastone Pavilion',
    subtitle: 'Vertico: Fabrication Lead',
    year: '2022',
    image: 'images/hexastone-pavilion_concrete-blocks.webp',
    alt: 'A shell structure assembled from 106 unique hexagonal 3D-printed concrete stones.',
    description: "A discrete compression shell only stands if its stones meet precisely, and across 106 unique stones the print tolerances stack. Translated the student design into fabrication data through the slicer's serial-production workflow and printed all stones in two days, seven minutes each on average. Dry-stacked with filler mortar, the pavilion now stands at its third location.",
    impact: [
      'Printed the 106 stones at an average of seven minutes each',
      'Dry-stacked with debonding oil and filler mortar, so the shell stays demountable',
      'Taken down and rebuilt twice'
    ],
    technologies: ['3DCP', 'Slicer Automation', 'Discrete Shells', 'Serial Production', 'Dry Stacking'],
    categories: ['fabrication'],
    metrics: { primary: '106', secondary: 'Unique Stones' }
  },
  'concrete-canoe': {
    title: '3D-Printed Concrete Canoe',
    subtitle: 'Vertico: Applied R&D',
    year: '2022',
    image: 'images/concrete-canoe_floating.jpg',
    alt: 'A watertight printed concrete canoe floating on water with two occupants.',
    description: 'Print a hull in flat layers and the unsupported spans collapse; concrete cannot print horizontal overhangs. With a method borrowed from Nubian vault construction, the hull was printed under a 45-degree inclination, turning 100% overhangs into stacked inclined layers. The canoe floated watertight and carried two people, at the time a first for printed concrete.',
    impact: [
      'Hull printed at a 45-degree inclination, reaching 100% overhang without support material',
      'Designed for a 250 kg payload and tested afloat with two paddlers',
      'Applies in-house inclined-printing R&D in a working, watertight product'
    ],
    technologies: ['3DCP', 'Inclined Slicing', 'Nubian Vaults', 'Buoyancy Design', 'Support-Free Printing'],
    categories: ['fabrication'],
    metrics: { primary: '45°', secondary: 'Print Inclination' }
  },
  'nonplanar-facade': {
    title: 'Non-Planar Facade Panels',
    subtitle: 'Vertico, TU Eindhoven & Neutelings Riedijk: Project Lead',
    year: '2023',
    image: 'images/nonplanar-facade_curved-panels.webp',
    alt: 'A modern building facade featuring curved, organic panels with a smooth, non-layered finish.',
    description: "Double-curved facade panels normally cost a milled mold each, discarded after casting. In NWO-funded design research with Neutelings Riedijk Architects and TU Eindhoven, a robot first shaped a reusable sand bed, then printed concrete non-planar on top of it. Led the project from Vertico's side; five test panels proved the mold-free workflow.",
    impact: [
      'Robot-shaped, reusable sand bed replaces single-use milled molds',
      'Five double-curved test panels produced in the research program',
      'Funded by NWO, with Neutelings Riedijk Architects and TU Eindhoven as partners'
    ],
    technologies: ['Non-Planar Printing', 'Sand Formwork', 'Robotics', 'Facade Systems', 'Design Research'],
    categories: ['fabrication'],
    metrics: { primary: '5', secondary: 'Test Panels' }
  },
  'efficient-bench': {
    title: 'Material-Efficient Bench',
    subtitle: 'Vertico: Public Installation, Delft',
    year: '2021',
    image: 'images/efficient-bench_curved-concrete-bench.webp',
    alt: "A smoothly curved 22-meter concrete retaining wall and bench in a children's playground.",
    description: "A solid cast retaining wall spends most of its concrete doing nothing. Printed with Vertico's set-on-demand system, this 22-meter curved wall-and-bench is hollow, cutting material use by up to 95%, and its seating height varies along the curve to suit children. It is installed at a children's playground in Delft.",
    impact: [
      'Hollow print uses up to 95% less material than solid casting',
      'Seating height sized for children where needed',
      'In public use in Delft'
    ],
    technologies: ['3DCP', 'Set-on-Demand Printing', 'Public Furniture', 'Mass Customization', 'Hollow Printing'],
    categories: ['fabrication'],
    metrics: { primary: '95%', secondary: 'Material Saved' }
  },
  'manhole-finishing': {
    title: 'Robotic Manhole Finishing',
    subtitle: 'Vertico & Summum Engineering: Execution Lead',
    year: '2023',
    image: 'images/manhole-finishing_robot-arm.webp',
    alt: 'An industrial robot arm with a specialized tool finishing the interior of a large concrete pipe.',
    description: 'Sewer manholes need smooth flow profiles, and the Netherlands alone counts 50,000 with unique geometry. Hand-smoothing is heavy work that fails occupational-health standards; CNC milling the prints broke the budget. Built a rounded sponge end-effector and the slicing algorithm that presses the concrete smooth while still malleable, shaping rather than cutting. The process advanced from TRL 3 to 6.',
    impact: [
      'Advanced robotic manhole fabrication to TRL 6',
      'Wrote the slicing algorithm for the smoothing toolpaths',
      'Formative smoothing met surface requirements within budget where CNC milling could not'
    ],
    technologies: ['3DCP', 'Robotics', 'End-Effector Design', 'Toolpath Generation', 'Post-Processing'],
    categories: ['fabrication'],
    metrics: { primary: 'TRL 3 to 6', secondary: 'Process Maturity' }
  },
  'algorithmic-timber-milling': {
    title: 'Algorithmic Timber Milling',
    subtitle: 'TU Delft: Robotic Fabrication',
    year: '2019',
    image: 'images/robotic-timber-milling_fabrication.gif', // Placeholder
    alt: 'A CNC milled timber block displaying two distinct textures: a smooth topographic surface and a chaotic, noise-based texture.',
    description: 'A TU Delft pavilion course left the team with unstructured milling points and no usable path through them. Ordering the points with a traveling-salesman (TSP) heuristic produced one continuous robotic toolpath, and since the tool angle follows the previous position, the ordering itself became a surface texture. K-means clustering rationalized the smoother topography zones.',
    impact: [
      'TSP ordering turned the unstructured points into one continuous toolpath',
      'Emergent surface texture, produced by the toolpath ordering',
      'Aligned timber grain with principal stress lines using Karamba3D beam packing'
    ],
    technologies: ['Robotic Milling', 'TSP', 'K-Means Clustering', 'Karamba3D', 'Toolpath Generation'],
    categories: ['fabrication', 'software'],
    metrics: { primary: 'TSP', secondary: 'Toolpath Ordering' },
    gallery: [
      {
        src: 'images/robotic-timber-milling_texture.jpeg',
        caption: 'Milled textures: K-means clustered topography (left) beside the TSP-ordered point pattern (right).'
      },
      {
        src: 'images/robotic-timber-milling_diagram.jpg', 
        caption: 'Beam packing in Karamba3D: grain along the principal stress lines.'
      },
      {
        src: 'images/robotic-timber-milling_rough.gif', 
        caption: 'Roughing pass: larger bits remove stock before the finishing toolpath.'
      }
    ]
  },
  'bioreceptive-wall': {
    title: 'Bioreceptive Living Wall',
    subtitle: 'Vertico & TU Delft: Research Collaboration',
    year: '2023',
    image: 'images/bioreceptive-wall_moss-texture.jpg',
    alt: 'A textured 3D-printed concrete surface hosting living moss.',
    description: "Moss could cool facades through evapotranspiration, but standard concrete gives it nowhere to take hold. Set up a research collaboration with TU Delft PhD researcher Max Veeger to test printed concrete's layered texture as a moss substrate. The demonstrator panel sustained living moss under indoor conditions with occasional wetting, and the work continued as a master's thesis.",
    impact: [
      'Demonstrator panel kept moss alive indoors',
      'Initiated the collaboration between Vertico and TU Delft; served on the follow-up thesis committee',
      'Now growing into a joint research proposal to scale the system toward market'
    ],
    technologies: ['3DCP', 'Bioreceptivity', 'Surface Texture', 'Evapotranspiration', 'Moss Substrate'],
    categories: ['fabrication'],
    metrics: { primary: 'Moss', secondary: 'Sustained Growth' }
  },
  'overhang-printing': {
    title: 'Overhangs Beyond 90 Degrees',
    subtitle: 'Vertico & SIKA: Material R&D',
    year: '2022',
    image: 'images/overhang-printing_abstract-concrete.webp',
    alt: 'An abstract, flowing concrete form with a steep unsupported overhang.',
    description: "Wet concrete deforms under the next layer's weight, which caps how far a print can lean. A two-year material collaboration with SIKA produced controlled-setting mixes for Vertico's set-on-demand system, so setting happens on command rather than on the mix's own clock. The result is overhangs beyond 90 degrees, geometry that was unprintable five years earlier.",
    impact: [
      'Controlled-setting mixes print overhangs beyond 90 degrees without support material',
      'Binder content cut by 65% in the same material program',
      'Embodied carbon down by up to 80% on realized projects'
    ],
    technologies: ['3DCP', 'Set-on-Demand Printing', 'Controlled-Setting Mixes', 'Material Development', 'Embodied Carbon'],
    categories: ['fabrication'],
    metrics: { primary: '90°+', secondary: 'Overhang Angle' }
  },
  'technoledge': {
    title: 'Interactive Bio-Pavilion',
    subtitle: 'TU Delft: Interactive Design',
    year: '2018',
    image: 'images/interactive Bio-Pavilion.webp',
    alt: 'An interactive light installation within a woven pavilion structure.',
    description: "A pavilion woven from hemp and bone glue needed a way to respond to the people walking under it. As part of the interaction team, connected an Xbox Kinect to Arduino-driven LEDs: hand positions are tracked as points in space, and each light's intensity follows its proximity to them. Exhibited at full scale in Prague, the pavilion drew visitors into movement; some danced with it.",
    impact: [
      "Hand tracking in 3D space drives each LED's intensity",
      'Bio-based composite pavilion, woven from hemp and bone glue',
      'Exhibited on a university campus in Prague'
    ],
    technologies: ['Kinect', 'Arduino', 'Motion Tracking', 'HCI', 'Bio-Composites'],
    categories: ['software', 'fabrication'],
    metrics: { primary: 'Kinect', secondary: 'Hand Tracking' }
  },
  'zero-energy-mooc': {
    title: 'Zero-Energy Design MOOC',
    subtitle: 'TU Delft: Freelance Course Author',
    year: '2019',
    image: 'images/zero-energy-mooc_course-hero.jpg',
    alt: 'A digital course interface showing zero-energy building concepts and energy analysis modules.',
    description: 'Co-authored the content of TU Delft\'s "Zero-Energy Design" MOOC, a seven-week course spanning passive and active energy reduction, energy reuse, and on-site production. Free on edX, it reaches 30,000+ learners a year. In 2020 the course won the edX Prize for Exceptional Contributions in Online Teaching, selected from 10 finalists out of 3,000+ edX courses.',
    impact: [
      'Course won the 2020 edX Prize from a field of 10 global finalists',
      'Reaches 30,000+ learners a year, 25,594 of them enrolled on edX',
      'Written freelance alongside a building-physics teaching position at TU Delft'
    ],
    technologies: ['Building Physics', 'Energy Modeling', 'Curriculum Design', 'edX', 'Online Teaching'],
    categories: ['structural'],
    metrics: { primary: '30,000+', secondary: 'Learners per Year' }
  },
  'vertico-training': {
    title: '3DCP Training Program',
    subtitle: 'Vertico: Curriculum & Delivery',
    year: '2021',
    image: 'images/vertico-training_workshop.jpg',
    alt: 'A technical workshop session teaching parametric design principles for concrete printing.',
    description: "Clients who buy a printer or slicer still have to learn to design for it: printable geometry follows strict manufacturing rules. Built Vertico's three-day training program covering parametric modeling, design-for-manufacturing (DfM) rules, slicing, and on-site robot operation. Now curating the curriculum and teaching the advanced sessions, while colleagues deliver the standard program.",
    impact: [
      'Trained 20+ companies and universities in parametric modeling, slicing, and robotic fabrication',
      'Ends in hands-on robot operation on site',
      'Standard program now delivered by colleagues'
    ],
    technologies: ['Rhino', 'Grasshopper', 'DfM', 'Robot Operation', 'Curriculum Design'],
    categories: ['software'],
    metrics: { primary: '20+', secondary: 'Organizations Trained' }
  },
  'placemaking-vr': {
    title: 'VR for Urban Decision-Making',
    subtitle: 'BFAS: Visualization',
    year: '2017',
    image: 'images/placemaking-vr_workshop.jpg',
    alt: 'A user wearing a VR headset experiencing an urban design study at eye level.',
    description: 'A proposed building-height increase had stalled: 2D solar studies could not convey its impact to the client and municipality. Modeling the project in Revit and bringing stakeholders into VR through Enscape let them experience the shadows at eye level, and the standstill broke. Presented the approach at Placemaking Week 2017, when eye-level VR review was still uncommon.',
    impact: [
      'VR solar studies broke the planning standstill',
      'Argued for eye-level VR review at Placemaking Week 2017',
      "Approach later used to show Amsterdam's municipality streets with and without added greenery"
    ],
    technologies: ['VR', 'Enscape', 'Revit', 'Solar Studies', 'Urban Design'],
    categories: ['software'],
    metrics: { primary: '1:1', secondary: 'Eye-Level Scale' }
  },
};