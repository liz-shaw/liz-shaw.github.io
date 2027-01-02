export const taxonomy = {
  mathematics: {
    label: 'Mathematics',
    topics: {
      高等数学: '高等数学',
      analysis: 'Analysis & Calculus',
      'linear-algebra': 'Linear Algebra',
      probability: 'Probability & Statistics',
      'probability-and-statistics': '概率与统计',
      optimization: 'Optimization',
      数理方法: '数理方法',
      'discrete-math': 'Discrete Mathematics',
      'numerical-methods': 'Numerical Methods',
    },
  },
  'computer-science': {
    label: 'Computer Science',
    topics: {
      algorithms: 'Data Structures & Algorithms',
      'computer-organization-and-architecture': '计算机组成与体系结构',
      architecture: 'Computer Architecture',
      'operating-systems': 'Operating Systems',
      networks: 'Computer Networks',
      databases: 'Databases',
      theory: 'Theory of Computation',
    },
  },
  'machine-learning': {
    label: 'Machine Learning',
    topics: {
      'math-modeling': 'Math Modeling',
      'machine-learning': '机器学习方法',
      'deep-learning': 'Deep Learning',
      'gpu-deep-learning': 'GPU Deep Learning',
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
      系统模型和控制: '系统模型与控制',
      数字信号处理: '数字信号处理',
      理论力学: '理论力学',
      流体力学: '流体力学',
      工程热力学ⅰ: '工程热力学Ⅰ',
      工程材料: '工程材料',
      robotics: 'Robotics',
      mechanics: 'Mechanics & Energy',
    },
  },
  robotics: {
    label: 'Robotics',
    topics: { kinematics: 'Kinematics', dynamics: 'Dynamics', control: 'Robot Control' },
  },
  其他: {
    label: '其他',
    topics: { 物理学: '物理学', 神经科学: '神经科学' },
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
