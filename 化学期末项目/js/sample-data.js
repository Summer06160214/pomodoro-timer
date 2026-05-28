const SAMPLE_DATA = [
  {
    id: 1,
    question: "A 2.50 g sample of an unknown metal carbonate, MCO3, is dissolved in water and titrated with 0.150 M HCl. If 35.2 mL of acid is required to reach the equivalence point, what is the identity of the metal M? (Molar mass of CO3 = 60.01 g/mol)",
    studentAnswer: "I got M = 58.7 g/mol, so the metal is Ni",
    correctAnswer: "M = 40.1 g/mol, the metal is Calcium (Ca)",
    explanation: "Student incorrectly used the volume of acid as the number of moles instead of calculating moles from M x V. Also confused the stoichiometry - metal carbonate reacts 1:2 with HCl, not 1:1."
  },
  {
    id: 2,
    question: "The photoelectron spectrum of chlorine shows peaks at binding energies of 273 MJ/mol, 25.3 MJ/mol, 2.38 MJ/mol, and 1.21 MJ/mol. Which peak corresponds to the 3p electrons?",
    studentAnswer: "The peak at 273 MJ/mol because it has the highest energy",
    correctAnswer: "The peak at 1.21 MJ/mol - the 3p electrons are valence electrons with the lowest binding energy",
    explanation: "Student confused binding energy with orbital energy. Higher binding energy means electrons are held more tightly (core electrons), not that they have more energy. Valence electrons have the LOWEST binding energy."
  },
  {
    id: 3,
    question: "For the reaction N2(g) + 3H2(g) ⇌ 2NH3(g), ΔH° = -92 kJ/mol. If the temperature is increased at constant volume, what happens to the equilibrium constant K?",
    studentAnswer: "K increases because higher temperature speeds up the reaction",
    correctAnswer: "K decreases because the reaction is exothermic; increasing temperature favors the endothermic reverse reaction",
    explanation: "Student confused reaction rate with equilibrium position. Temperature affects both, but for an exothermic reaction, increasing T shifts equilibrium toward reactants, decreasing K."
  },
  {
    id: 4,
    question: "A 0.10 M solution of a weak acid HA has a pH of 3.50. Calculate the Ka of the acid.",
    studentAnswer: "Ka = [H+][A-]/[HA] = (10^-3.5)^2 / 0.10 = 3.16 × 10^-7",
    correctAnswer: "Ka = (10^-3.5)^2 / (0.10 - 10^-3.5) ≈ 3.16 × 10^-6. Using the approximation [HA] ≈ 0.10 M is valid here, but student made an arithmetic error in exponent: (10^-3.5)^2 = 10^-7, divided by 0.10 = 10^-6, not 10^-7.",
    explanation: "Student made a significant calculation error - dividing by 0.10 should increase the exponent by 1 (from 10^-7 to 10^-6), not keep it the same."
  },
  {
    id: 5,
    question: "Draw the Lewis structure for SO3^2- and determine the molecular geometry.",
    studentAnswer: "S is central with 3 O atoms single bonded, total 24 valence electrons, trigonal planar",
    correctAnswer: "S is central with resonance structures; one S=O double bond and two S-O single bonds with formal charges. Electron geometry is tetrahedral, molecular geometry is trigonal pyramidal.",
    explanation: "Student forgot to account for the 2- charge when counting valence electrons (should be 26, not 24). Also did not consider resonance or formal charge optimization, leading to wrong geometry."
  },
  {
    id: 6,
    question: "For the reaction 2NO(g) + O2(g) → 2NO2(g), the rate law is found to be Rate = k[NO]^2[O2]. If the concentration of NO is doubled and O2 is tripled, by what factor does the rate increase?",
    studentAnswer: "The rate increases by a factor of 5 (2 + 3)",
    correctAnswer: "Rate increases by factor of 12: (2)^2 × (3) = 4 × 3 = 12",
    explanation: "Student added the factors instead of multiplying, and did not square the [NO] term despite the rate law clearly showing [NO]^2."
  },
  {
    id: 7,
    question: "Calculate ΔG° at 298 K for the reaction: 2Al(s) + Fe2O3(s) → 2Fe(s) + Al2O3(s). Given: ΔH°f (Al2O3) = -1675 kJ/mol, ΔH°f (Fe2O3) = -824 kJ/mol, S°(Al) = 28 J/mol·K, S°(Fe2O3) = 90 J/mol·K, S°(Fe) = 27 J/mol·K, S°(Al2O3) = 51 J/mol·K",
    studentAnswer: "ΔG° = ΔH° = (-1675) - (-824) = -851 kJ/mol. I ignored entropy because solids don't have entropy.",
    correctAnswer: "ΔH° = -851 kJ/mol. ΔS° = [2(27) + 51] - [2(28) + 90] = 105 - 146 = -41 J/mol·K = -0.041 kJ/mol·K. ΔG° = -851 - (298)(-0.041) = -851 + 12.2 = -838.8 kJ/mol",
    explanation: "Student incorrectly assumed solids have no entropy. All substances have entropy. The entropy term, while small compared to enthalpy for this reaction, still contributes to ΔG°."
  },
  {
    id: 8,
    question: "A voltaic cell consists of Ag+/Ag (E° = +0.80 V) and Cu2+/Cu (E° = +0.34 V). Calculate E°cell and identify which electrode is the cathode.",
    studentAnswer: "E°cell = 0.80 - 0.34 = 0.46 V. Cu2+/Cu is the cathode because it has the lower reduction potential",
    correctAnswer: "E°cell = 0.80 - 0.34 = 0.46 V. Ag+/Ag is the cathode (higher reduction potential = reduction occurs there). Cu is the anode.",
    explanation: "Student calculated E°cell correctly but reversed the cathode/anode identification. The species with the HIGHER reduction potential is reduced at the cathode."
  },
  {
    id: 9,
    question: "Which has the higher boiling point: CH3CH2OH or CH3OCH3? Explain using intermolecular forces.",
    studentAnswer: "CH3OCH3 has a higher boiling point because it has a larger molecular mass",
    correctAnswer: "CH3CH2OH has a higher boiling point because it can form hydrogen bonds (has O-H bond). CH3OCH3 can only form dipole-dipole interactions, which are weaker.",
    explanation: "Student incorrectly prioritized molecular mass over intermolecular force strength. Both have the same molecular formula (C2H6O, same molar mass), but ethanol has hydrogen bonding while dimethyl ether does not."
  },
  {
    id: 10,
    question: "A buffer solution contains 0.20 M NH3 and 0.20 M NH4Cl. The Kb of NH3 is 1.8 × 10^-5. Calculate the pH of this buffer.",
    studentAnswer: "pOH = pKb + log([base]/[acid]) = 4.74 + log(0.20/0.20) = 4.74 + 0 = 4.74. pH = 14 - 4.74 = 9.26. Wait, I used base/acid but NH4Cl is the acid, so it should be correct.",
    correctAnswer: "Using Henderson-Hasselbalch: pOH = pKb + log([NH4+]/[NH3]) = 4.74 + log(0.20/0.20) = 4.74. pH = 14 - 4.74 = 9.26. The answer is actually correct, but the student's reasoning is incomplete - they didn't explicitly identify NH4+ as the conjugate acid.",
    explanation: "Student's numerical answer is correct but shows weak conceptual understanding. They used the formula without clearly identifying the acid/base pair. On a free-response question, this would lose reasoning points."
  }
];
