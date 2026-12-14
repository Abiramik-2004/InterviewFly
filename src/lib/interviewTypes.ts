// Single source of truth for interview types. To add a new type, add it here (and a photo mapping
// in personas.ts if you want a different interviewer face). Everything else picks it up.

export const INTERVIEW_TYPES = [
  'DSA',
  'Java',
  'Python',
  'JavaScript',
  'SQL',
  'CS Fundamentals',
  'System Design',
  'Behavioral',
  'Critical Thinking',
  'Personality',
] as const

export type InterviewType = (typeof INTERVIEW_TYPES)[number]

export type TypeInfo = {
  topics: string[] // fixed list so progress charts add up (the AI must pick one)
  kindHint: string // what kind of question to ask
  resumeHint: string // how to use the resume for this type
  gradingHint: string // what to look for when grading
  placeholder: string // hint text in the answer box
}

const SKILL_RESUME_HINT =
  'If the resume mentions relevant skills or projects, ask about them; otherwise keep the question standard.'

export const TYPE_INFO: Record<InterviewType, TypeInfo> = {
  DSA: {
    topics: [
      'Arrays & Strings',
      'Hash Maps',
      'Two Pointers & Sliding Window',
      'Linked Lists',
      'Stacks & Queues',
      'Trees & Graphs',
      'Recursion & Backtracking',
      'Dynamic Programming',
      'Sorting & Searching',
      'Heaps',
    ],
    kindHint: 'The question should be a self-contained coding problem with a short example input and output.',
    resumeHint:
      "Keep the problem self-contained and standard. You may theme its story to the candidate's domain, but it must not depend on resume details.",
    gradingHint: 'Judge correctness, time and space complexity, and edge cases.',
    placeholder: 'Explain your approach, then write your code and its time/space complexity...',
  },

  Java: {
    topics: [
      'OOP Concepts',
      'Collections',
      'Multithreading',
      'Exception Handling',
      'JVM & Memory',
      'Streams & Lambdas',
      'Strings & Immutability',
      'Core Language',
    ],
    kindHint:
      'Ask ONE Java interview question. Vary the style: either a core concept to explain (OOP, collections, multithreading, exceptions, JVM memory, streams) or a short code snippet where the candidate predicts the output or finds the bug. Assume Java 17 or newer.',
    resumeHint: SKILL_RESUME_HINT,
    gradingHint:
      'Judge technical accuracy in Java. For code snippets, check the exact output or bug reasoning. The model answer should include short Java examples in fenced java blocks.',
    placeholder: 'Explain the concept in your own words, then add a short Java example if it helps...',
  },

  Python: {
    topics: [
      'Core Language',
      'Data Structures',
      'OOP',
      'Decorators & Generators',
      'Memory & the GIL',
      'Error Handling',
      'Standard Library',
    ],
    kindHint:
      'Ask ONE Python 3 interview question. Vary the style: either a core concept to explain (data structures, OOP, decorators, generators, the GIL, memory) or a short snippet where the candidate predicts the output, fixes a bug or writes a small function.',
    resumeHint: SKILL_RESUME_HINT,
    gradingHint:
      'Judge technical accuracy in Python and whether the answer is idiomatic. The model answer should include short examples in fenced python blocks.',
    placeholder: 'Explain the concept, or write your Python code and walk through how it works...',
  },

  JavaScript: {
    topics: [
      'Closures & Scope',
      'Event Loop & Async',
      'Promises & async/await',
      'Prototypes & this',
      'ES6+ Features',
      'DOM & Browser',
      'Error Handling',
    ],
    kindHint:
      'Ask ONE JavaScript interview question about closures, scope, the event loop, promises and async/await, this, prototypes or modern ES6+ features. It may include a short snippet where the candidate predicts the output, or ask them to write a small function.',
    resumeHint: SKILL_RESUME_HINT,
    gradingHint:
      'Judge technical accuracy in JavaScript, especially asynchronous behaviour and execution order. The model answer should include short examples in fenced javascript blocks.',
    placeholder: 'Explain the concept, or write your code and describe what it prints and why...',
  },

  SQL: {
    topics: [
      'Joins',
      'Aggregation & Grouping',
      'Subqueries & CTEs',
      'Window Functions',
      'Indexes & Performance',
      'Normalization',
      'Transactions & ACID',
      'Query Writing',
    ],
    kindHint:
      'Ask ONE SQL interview question. For query-writing problems, include a small schema (table names and columns) and 3 to 5 sample rows inside the question, then ask for the query. You may instead ask a concept question (joins, indexes, normalization, transactions, window functions).',
    resumeHint: SKILL_RESUME_HINT,
    gradingHint:
      'Judge query correctness (joins, NULL handling, duplicates, grouping) and efficiency. Accept any common SQL dialect but note dialect-specific parts. The model answer should use a fenced sql block with a short explanation.',
    placeholder: 'Write your SQL query, then explain how it works and any edge cases (NULLs, duplicates)...',
  },

  'CS Fundamentals': {
    topics: ['Operating Systems', 'Databases', 'Computer Networks', 'OOP Principles', 'Concurrency'],
    kindHint:
      'Ask ONE core computer-science question that fresher and junior candidates are commonly asked, from operating systems, databases, computer networks or OOP principles (for example process vs thread, deadlock, ACID, TCP vs UDP, normalization). It should be answerable in a few paragraphs.',
    resumeHint: SKILL_RESUME_HINT,
    gradingHint:
      'Judge conceptual accuracy and clarity, and whether the candidate gives a concrete real-world example.',
    placeholder: 'Define the concept clearly, then give an example and mention trade-offs or when it applies...',
  },

  'System Design': {
    topics: ['Scalability', 'Databases', 'Caching', 'APIs', 'Messaging & Queues', 'Reliability', 'Networking'],
    kindHint: 'The question should be a realistic design prompt (e.g. "Design a URL shortener").',
    resumeHint: 'Prefer a design prompt related to the technologies or domain in the resume.',
    gradingHint: 'Judge requirements gathering, components, data model, scaling and trade-offs.',
    placeholder: 'Cover requirements, components, data model, scaling, and trade-offs...',
  },

  Behavioral: {
    topics: ['Leadership', 'Conflict', 'Failure & Learning', 'Teamwork', 'Prioritization', 'Initiative'],
    kindHint: 'The question should ask about a past experience (the candidate will answer using the STAR method).',
    resumeHint: 'Ask about a specific project, role or achievement mentioned in the resume.',
    gradingHint: 'Judge use of the STAR method, specific details, and the impact of the result.',
    placeholder: 'Use the STAR method: Situation, Task, Action, Result...',
  },
    'Critical Thinking': {
    topics: [
      'Logical Reasoning',
      'Puzzles & Brain Teasers',
      'Estimation',
      'Data Interpretation',
      'Decision Making',
      'Problem Breakdown',
    ],
    kindHint:
      'Ask ONE critical-thinking question that needs no special knowledge. Choose one style: a logic puzzle, an estimation question (for example "How many ... in a city?"), a short scenario where the candidate must weigh options and decide, a small set of facts to interpret, or an argument whose flaw they must spot. Put every fact needed inside the question. Keep it under 5 sentences.',
    resumeHint: 'Keep the question self-contained. You may theme the scenario to the candidate\'s field.',
    gradingHint:
      'Judge the reasoning process more than the final answer: clear structure, stated assumptions, logical steps, sensible numbers, and a clear conclusion. Reward good reasoning even if the final number is off. The ideal answer should show the thinking in short steps.',
    placeholder: 'Think out loud: state your assumptions, break the problem into steps, then give your answer...',
  },

  Personality: {
    topics: [
      'Self Introduction',
      'Strengths & Weaknesses',
      'Motivation & Goals',
      'Work Style',
      'Values & Culture Fit',
      'Handling Pressure',
    ],
    kindHint:
      'Ask ONE personality or HR question that interviewers commonly ask, such as "Tell me about yourself", strengths and weaknesses, why this career, where you see yourself in five years, how you handle pressure or feedback, what motivates you, or how you work in a team. It should be answerable in about a minute.',
    resumeHint:
      'If the resume shows a career change, gap, achievement or interest, ask a personal question about it; otherwise ask a standard one.',
    gradingHint:
      'There is no single right answer. Judge honesty, self-awareness, specific details instead of generic phrases, relevance to the role, and a clear, concise delivery of about one minute. The ideal answer should be a short sample the candidate could say, written in the first person.',
    placeholder: 'Answer the way you would speak to the interviewer: honest, specific, and about a minute long...',
  },
}