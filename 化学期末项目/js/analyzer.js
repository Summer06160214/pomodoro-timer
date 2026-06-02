class ErrorAnalyzer {
  constructor(provider, apiKey, model) {
    this.provider = provider;
    this.apiKey = apiKey;
    this.model = model;
    this.progress = 0;
    this.total = 0;
    this.onProgress = null;
  }

  async analyzeAll(questions) {
    this.total = questions.length;
    this.progress = 0;

    const singleAnalyses = [];
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      this.updateProgress(i, `Analyzing Question ${i + 1} of ${questions.length}...`);

      try {
        const analysis = await analyzeSingleQuestion(
          this.provider,
          this.apiKey,
          this.model,
          q
        );
        singleAnalyses.push({
          question_id: q.id,
          question: q.question.substring(0, 100) + '...',
          ...analysis
        });
      } catch (err) {
        singleAnalyses.push({
          question_id: q.id,
          question: q.question.substring(0, 100) + '...',
          knowledge_point: 'Unknown',
          sub_topic: 'Unknown',
          error_type: 'Analysis failed',
          error_reason: err.message,
          weakness: 'Could not analyze',
          suggestion: 'Please check API connection and retry'
        });
      }
    }

    this.updateProgress(questions.length, 'Generating overall analysis...');

    let overallAnalysis;
    try {
      overallAnalysis = await analyzeOverall(
        this.provider,
        this.apiKey,
        this.model,
        singleAnalyses
      );
    } catch (err) {
      overallAnalysis = this.generateFallbackOverall(singleAnalyses);
    }

    this.updateProgress(questions.length, 'Complete!');

    return {
      single_analyses: singleAnalyses,
      overall_analysis: overallAnalysis,
      timestamp: new Date().toISOString()
    };
  }

  updateProgress(current, message) {
    this.progress = current;
    if (this.onProgress) {
      this.onProgress({ current, total: this.total, message });
    }
  }

  generateFallbackOverall(singleAnalyses) {
    const knowledgeDistribution = {};
    const errorTypeStats = {};
    const weaknesses = {};

    singleAnalyses.forEach(a => {
      const kp = a.knowledge_point || 'Unknown';
      knowledgeDistribution[kp] = (knowledgeDistribution[kp] || 0) + 1;

      const et = a.error_type || 'Unknown';
      errorTypeStats[et] = (errorTypeStats[et] || 0) + 1;

      const w = a.weakness || 'Unknown';
      weaknesses[w] = (weaknesses[w] || 0) + 1;
    });

    const repeatedWeaknesses = Object.entries(weaknesses)
      .filter(([_, count]) => count > 1)
      .map(([w, _]) => w)
      .slice(0, 3);

    const priorityList = Object.entries(knowledgeDistribution)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([topic, count], i) => ({
        rank: i + 1,
        topic,
        unit: topic,
        priority_score: Math.round((count / singleAnalyses.length) * 100),
        reason: `${count} error(s) identified in this area`,
        suggested_resources: ['Review textbook chapter', 'Practice FRQ problems']
      }));

    // Compute unit mastery: each error costs 15 points, floor at 20%
    const unitMastery = {};
    const unitNames = Object.keys(AP_CHEMISTRY_TOPICS);
    unitNames.forEach(unitName => {
      const errorsInUnit = knowledgeDistribution[unitName] || 0;
      unitMastery[unitName] = errorsInUnit === 0 ? 100 : Math.max(20, Math.round(100 - errorsInUnit * 15));
    });

    return {
      knowledge_distribution: knowledgeDistribution,
      error_type_stats: errorTypeStats,
      repeated_weaknesses: repeatedWeaknesses,
      core_problems: ['Multiple knowledge gaps identified across different units'],
      unit_mastery: unitMastery,
      priority_list: priorityList,
      study_plan: {
        immediate_actions: ['Review errors with teacher', 'Re-read textbook chapters'],
        weekly_focus: ['Focus on most frequent error types'],
        estimated_time_to_mastery: '4-6 weeks with 5 hours/week'
      }
    };
  }
}
