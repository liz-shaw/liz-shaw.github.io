export const taxonomy = {
  mathematics: {
    label: 'Mathematics',
    topics: {
      analysis: 'Analysis & Calculus',
      'linear-algebra': 'Linear Algebra',
      probability: 'Probability & Statistics',
      optimization: 'Optimization',
      'discrete-math': 'Discrete Mathematics',
      'numerical-methods': 'Numerical Methods',
    },
  },
  'computer-science': {
    label: 'Computer Science',
    topics: {
      algorithms: 'Data Structures & Algorithms',
      architecture: 'Computer Architecture',
      'operating-systems': 'Operating Systems',
      networks: 'Computer Networks',
      databases: 'Databases',
      theory: 'Theory of Computation',
    },
  },
  'artificial-intelligence': {
    label: 'Artificial Intelligence',
    topics: {
      'machine-learning': 'Machine Learning',
      'deep-learning': 'Deep Learning',
      'reinforcement-learning': 'Reinforcement Learning',
      'search-optimization': 'Search & Optimization',
      'language-models': 'Language Models',
      'ai-engineering': 'AI Engineering',
    },
  },
  'software-engineering': {
    label: 'Software Engineering',
    topics: {
      programming: 'Programming Languages',
      'software-design': 'Software Design',
      testing: 'Testing & Reliability',
      devops: 'DevOps & Tooling',
      web: 'Web Development',
    },
  },
  engineering: {
    label: 'Engineering',
    topics: {
      modeling: 'Systems Modeling',
      control: 'Control Systems',
      robotics: 'Robotics',
      mechanics: 'Mechanics & Energy',
    },
  },
} as const;

export type Subject = keyof typeof taxonomy;

export const personalCategories = { reading: 'Reading', thoughts: 'Thoughts' } as const;
export type PersonalCategory = keyof typeof personalCategories;

export const tags = {
  optimization: 'Optimization',
  convexity: 'Convexity',
  convergence: 'Convergence',
  'matrix-methods': 'Matrix Methods',
  algorithms: 'Algorithms',
  mdp: 'MDP',
  books: 'Books',
  reflection: 'Reflection',
} as const;

export const libraryKinds = {
  'course-notes': 'Course Notes',
  'study-guide': 'Study Guide',
  book: 'Book',
} as const;
