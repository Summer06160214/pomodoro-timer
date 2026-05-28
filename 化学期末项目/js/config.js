// AP Chemistry Knowledge Points based on College Board AP Chemistry Course and Exam Description
const AP_CHEMISTRY_TOPICS = {
  'Unit 1: Atomic Structure and Properties': {
    weight: '7-9%',
    topics: [
      'Moles and molar mass',
      'Mass spectroscopy of elements',
      'Elemental composition and purity',
      'Composition of mixtures',
      'Atomic structure and electron configuration',
      'Photoelectron spectroscopy (PES)',
      'Periodic trends'
    ]
  },
  'Unit 2: Molecular and Ionic Compound Structure and Properties': {
    weight: '7-9%',
    topics: [
      'Types of chemical bonds',
      'Intramolecular force and potential energy',
      'Structure of ionic solids',
      'Structure of metals and alloys',
      'Lewis electron diagrams',
      'Resonance and formal charge',
      'VSEPR and bond hybridization'
    ]
  },
  'Unit 3: Intermolecular Forces and Properties': {
    weight: '18-22%',
    topics: [
      'Intermolecular forces',
      'Properties of solids',
      'Solids, liquids, and gases',
      'Ideal gas law',
      'Kinetic molecular theory',
      'Deviation from ideal gas law',
      'Solutions and mixtures',
      'Representations of solutions',
      'Separation of solutions and mixtures',
      'Chromatography'
    ]
  },
  'Unit 4: Chemical Reactions': {
    weight: '7-9%',
    topics: [
      'Introduction to reactions',
      'Net ionic equations',
      'Representations of reactions',
      'Physical and chemical changes',
      'Stoichiometry',
      'Titrations',
      'Types of chemical reactions',
      'Introduction to acid-base reactions',
      'Oxidation-reduction reactions'
    ]
  },
  'Unit 5: Kinetics': {
    weight: '7-9%',
    topics: [
      'Reaction rate',
      'Rate law',
      'Concentration changes over time',
      'Elementary reactions',
      'Collision theory',
      'Reaction mechanism',
      'Catalysis'
    ]
  },
  'Unit 6: Thermodynamics': {
    weight: '7-9%',
    topics: [
      'Endothermic and exothermic processes',
      'Energy diagrams',
      'Heat transfer and thermal equilibrium',
      'Heat capacity and calorimetry',
      'Energy of phase changes',
      'Introduction of enthalpy of reaction',
      'Bond enthalpies',
      'Enthalpy of formation',
      "Hess's law"
    ]
  },
  'Unit 7: Equilibrium': {
    weight: '7-9%',
    topics: [
      'Introduction to equilibrium',
      'Direction of reversible reactions',
      'Reaction quotient and equilibrium constant',
      'Calculating the equilibrium constant',
      'Magnitude of the equilibrium constant',
      'Properties of the equilibrium constant',
      'Calculating equilibrium concentrations',
      'Representations of equilibrium',
      "Le Chatelier's principle"
    ]
  },
  'Unit 8: Acids and Bases': {
    weight: '11-15%',
    topics: [
      'Introduction to acids and bases',
      'pH and pOH',
      'Weak acid and base equilibria',
      'Acid-base reactions and buffers',
      'Acid-base titrations',
      'Molecular structure of acids and bases',
      'pH and pKa'
    ]
  },
  'Unit 9: Applications of Thermodynamics': {
    weight: '7-9%',
    topics: [
      'Entropy and Gibbs free energy',
      'Thermodynamic and kinetic control',
      'Free energy and equilibrium',
      'Coupled reactions',
      'Electrochemistry and electrochemical cells',
      'Cell potential and free energy',
      'Cell potential under nonstandard conditions',
      'Electrolysis and Faraday\'s law'
    ]
  }
};

const ERROR_TYPES = [
  'Conceptual misunderstanding',
  'Calculation error',
  'Formula misapplication',
  'Reading comprehension error',
  'Knowledge gap',
  'Unit conversion error',
  'Significant figure error',
  'Chemical equation balancing error',
  'Lewis structure error',
  'Stoichiometry setup error'
];

const AI_PROVIDERS = {
  openai: {
    name: 'OpenAI',
    endpoint: 'https://api.openai.com/v1/chat/completions',
    model: 'gpt-4o',
    models: ['gpt-4o', 'gpt-4o-mini'],
    headers: (key) => ({
      'Authorization': `Bearer ${key}`,
      'Content-Type': 'application/json'
    })
  },
  anthropic: {
    name: 'Anthropic',
    endpoint: 'https://api.anthropic.com/v1/messages',
    model: 'claude-sonnet-4-6',
    models: ['claude-sonnet-4-6', 'claude-opus-4-7', 'claude-haiku-4-5'],
    headers: (key) => ({
      'x-api-key': key,
      'Content-Type': 'application/json',
      'anthropic-version': '2023-06-01'
    })
  },
  deepseek: {
    name: 'DeepSeek',
    endpoint: 'https://api.deepseek.com/chat/completions',
    model: 'deepseek-chat',
    models: ['deepseek-chat', 'deepseek-reasoner'],
    headers: (key) => ({
      'Authorization': `Bearer ${key}`,
      'Content-Type': 'application/json'
    })
  },
  qwen: {
    name: 'Tongyi Qianwen',
    endpoint: 'https://dashscope.aliyuncs.com/compatible-mode/v1/chat/completions',
    model: 'qwen-plus',
    models: ['qwen-plus', 'qwen-max'],
    headers: (key) => ({
      'Authorization': `Bearer ${key}`,
      'Content-Type': 'application/json'
    })
  },
  kimi: {
    name: 'Kimi',
    endpoint: 'https://api.moonshot.cn/v1/chat/completions',
    model: 'kimi-k2.5',
    models: ['kimi-k2.5', 'kimi-k2.6', 'kimi-k2.6-code-preview'],
    headers: (key) => ({
      'Authorization': `Bearer ${key}`,
      'Content-Type': 'application/json'
    })
  },
  'kimi-for-coding': {
    name: 'Kimi For Coding',
    endpoint: 'https://api.kimi.com/coding/v1/messages',
    model: 'kimi-for-coding',
    models: ['kimi-for-coding', 'kimi-k2.5', 'kimi-k2.6'],
    headers: (key) => ({
      'x-api-key': key,
      'Content-Type': 'application/json',
      'anthropic-version': '2023-06-01'
    })
  }
};

const SINGLE_QUESTION_PROMPT = `You are an expert AP Chemistry teacher analyzing student errors. Your goal is to diagnose learning weaknesses, NOT to provide answers.

Analyze the following AP Chemistry question that the student answered incorrectly. Return your analysis as a JSON object with these exact fields:

{
  "knowledge_point": "The specific AP Chemistry topic (choose from the official AP Chemistry curriculum units)",
  "sub_topic": "The specific sub-topic within that unit",
  "error_type": "Classify the error type: Conceptual misunderstanding, Calculation error, Formula misapplication, Reading comprehension error, Knowledge gap, Unit conversion error, Significant figure error, Chemical equation balancing error, Lewis structure error, or Stoichiometry setup error",
  "error_reason": "Detailed explanation of WHY the student made this error - what misconception or gap led to it",
  "weakness": "The underlying learning weakness this error reveals",
  "suggestion": "Specific, actionable advice for the student to address this weakness"
}

AP Chemistry Curriculum Units to reference:
1. Atomic Structure and Properties (moles, molar mass, electron configuration, periodic trends, PES)
2. Molecular and Ionic Compound Structure (chemical bonds, Lewis structures, VSEPR, hybridization)
3. Intermolecular Forces and Properties (IMFs, gas laws, solutions, chromatography)
4. Chemical Reactions (stoichiometry, titrations, redox, net ionic equations)
5. Kinetics (rate laws, reaction mechanisms, catalysis, collision theory)
6. Thermodynamics (enthalpy, calorimetry, Hess's law, bond enthalpies)
7. Equilibrium (Kc/Kp, reaction quotient, Le Chatelier's principle)
8. Acids and Bases (pH/pOH, buffers, titrations, pKa)
9. Applications of Thermodynamics (entropy, Gibbs free energy, electrochemistry, electrolysis)

IMPORTANT: Return ONLY valid JSON. No markdown formatting, no explanations outside the JSON.`;

const OVERALL_ANALYSIS_PROMPT = `You are an expert AP Chemistry teacher creating a knowledge gap map for a student. You have analyzed multiple errors from an AP Chemistry exam.

Based on the following individual question analyses, provide an overall assessment. Return as JSON:

{
  "knowledge_distribution": {
    "Unit Name": count,
    ...
  },
  "error_type_stats": {
    "Error Type": count,
    ...
  },
  "repeated_weaknesses": [
    "Weakness that appears in multiple questions",
    ...
  ],
  "core_problems": [
    "Fundamental learning problem identified from pattern analysis",
    ...
  ],
  "unit_mastery": {
    "Unit Name": score (0-100, estimated mastery percentage based on error frequency),
    ...
  },
  "priority_list": [
    {
      "rank": 1,
      "topic": "Topic name",
      "unit": "AP Chemistry Unit",
      "priority_score": 0-100,
      "reason": "Why this should be studied first",
      "suggested_resources": ["Resource type suggestion"]
    },
    ...
  ],
  "study_plan": {
    "immediate_actions": ["Action 1", "Action 2"],
    "weekly_focus": ["Week 1 focus", "Week 2 focus"],
    "estimated_time_to_mastery": "X weeks with Y hours/week"
  }
}

IMPORTANT:
- Return ONLY valid JSON
- The priority_list should have EXACTLY 5 items, ranked by urgency
- Consider both error frequency AND topic weight on the AP exam when ranking priorities
- Unit 3 (Intermolecular Forces) and Unit 8 (Acids and Bases) have higher exam weights (18-22% and 11-15%) so errors in these areas should be prioritized higher
- No markdown formatting outside JSON`;
