/**
 * ASTRO MILAAN — Complete 22 Major Arcana Tarot Cards Database
 *
 * Original, deeply crafted, non-superstitious meanings across upright, reversed,
 * love, career, finance, personal growth, symbolism, FAQs, and curated Yes/No mappings.
 */

import { TarotCard } from './tarotTypes';

export const MAJOR_ARCANA_CARDS: TarotCard[] = [
  {
    id: 'major-00-the-fool',
    slug: 'the-fool',
    name: 'The Fool',
    number: 0,
    romanNumeral: '0',
    arcana: 'Major Arcana',
    suit: null,
    element: 'Air',
    astrologyAssociation: 'Uranus · Air of New Beginnings',
    artworkMotif: 'fool-cliff-sun',
    shortDescription:
      'Open-hearted beginnings, trust in life’s unfolding path, and stepping freshly beyond old assumptions.',
    symbolism:
      'A traveler stands near a sunlit ridge carrying a small satchel and a white rose, symbolizing innocence, unburdened potential, and readiness to learn through direct experience.',
    uprightMeaning:
      'The Fool marks an authentic threshold where curiosity outweighs fear. You are invited to begin with a beginner’s mind, release outdated scripts, and take a thoughtful first step into unfamiliar territory with optimism and awareness.',
    reversedMeaning:
      'Reversed, The Fool highlights hesitation rooted in fear of mistakes—or conversely, rushing ahead without checking practical footing. Pause to clarify what excites you versus where a simple safety check would serve you well.',
    loveMeaning: {
      upright:
        'Freshness, spontaneity, and meeting someone—or your existing partner—without rigid preconceptions. Allowing warmth and playful curiosity back into love opens genuine connection.',
      reversed:
        'Guardedness after past disappointment, or avoiding honest conversations about readiness and shared expectations. Take time to check whether you are holding back out of fear or moving faster than emotional trust allows.',
    },
    careerMeaning: {
      upright:
        'An encouraging signal to explore a new role, skill, or creative project with fresh perspective. Experimentation and willingness to learn quickly open unexpected doors.',
      reversed:
        'Doubting your readiness or leaping into an opportunity without reviewing scope, mentorship, or commitments. Map out one concrete first milestone before deciding.',
    },
    financeMeaning: {
      upright:
        'A fresh financial chapter—such as resetting spending habits, beginning a new savings plan, or funding a modest learning investment with clear boundaries.',
      reversed:
        'Impulsive purchases or ignoring essential fine print. Ground enthusiasm with a realistic budget and clear reserve cushion before committing funds.',
    },
    personalGrowth: {
      upright:
        'Cultivate wonder without abandoning common sense. Every skill you now master once began with a willingness to look inexperienced.',
      reversed:
        'Notice where perfectionism keeps you standing at the edge. Small, low-stakes experiments build real confidence faster than endless rehearsing.',
    },
    reflectionQuestion:
      'Where in my life am I being invited to trade rigid certainty for curious, mindful exploration?',
    keywords: {
      upright: ['New Beginnings', 'Curiosity', 'Spontaneity', 'Open Mind', 'Trust'],
      reversed: ['Hesitation', 'Recklessness', 'Overthinking', 'Fear of Change', 'Unpreparedness'],
    },
    yesNo: {
      upright: {
        answer: 'Yes',
        reason: 'The Fool upright encourages saying yes to a fresh beginning while keeping practical awareness awake.',
      },
      reversed: {
        answer: 'Maybe / Wait',
        reason: 'Reversed, The Fool advises checking overlooked details and grounding your footing before committing.',
      },
    },
    relatedCardSlugs: ['the-magician', 'the-world', 'ace-of-wands'],
    faqs: [
      {
        question: 'What does The Fool mean when it appears at the start of a reading?',
        answer:
          'The Fool signals a clean slate and an invitation to approach your question with openness rather than repeating past assumptions.',
      },
      {
        question: 'Is The Fool reversed a negative sign?',
        answer:
          'Not at all. Reversed, it simply nudges you to examine whether fear is holding you back or whether a little extra planning will make your leap wiser.',
      },
      {
        question: 'What does The Fool signify in a love reading?',
        answer:
          'It reflects light-heartedness, openness to new experiences, and releasing old emotional scripts so connection can unfold naturally.',
      },
    ],
  },
  {
    id: 'major-01-the-magician',
    slug: 'the-magician',
    name: 'The Magician',
    number: 1,
    romanNumeral: 'I',
    arcana: 'Major Arcana',
    suit: null,
    element: 'Air',
    astrologyAssociation: 'Mercury · Focused Craft & Will',
    artworkMotif: 'magician-infinity',
    shortDescription:
      'Resourcefulness, clear intention, and aligning skill with decisive action to bring ideas into form.',
    symbolism:
      'An infinity emblem hovers above a figure pointing skyward and earthward, with a wand, cup, sword, and pentacle arranged on the table—representing mastery of all four elements through conscious focus.',
    uprightMeaning:
      'The Magician reminds you that the essential tools, voice, and skills required for your next step are already within reach. Channel your scattered energy into one clear priority and translate intention into tangible action.',
    reversedMeaning:
      'Reversed, The Magician points to untapped potential, self-doubt, or diluted focus across too many competing plans. It also cautions against surface-level persuasion where genuine substance is needed.',
    loveMeaning: {
      upright:
        'Clear, confident communication and intentional care create magnetic warmth. Expressing your feelings authentically strengthens trust and mutual attraction.',
      reversed:
        'Mixed signals, holding back your true intentions, or feeling unsure of your worth. Honest clarity heals confusion far better than trying to manage impressions.',
    },
    careerMeaning: {
      upright:
        'A strong time to pitch ideas, showcase practical expertise, and take visible ownership of a project. Preparation and articulate communication work strongly in your favor.',
      reversed:
        'Procrastination, imposter feelings, or overpromising before the plan is solid. Narrow your focus to one deliverable you can execute with excellence.',
    },
    financeMeaning: {
      upright:
        'Active income growth through resourcefulness, negotiation, and applying existing talents strategically. Review skills you can monetize or streamline.',
      reversed:
        'Be cautious with flashy pitches or vague promises. Verify numbers independently and refocus on steady, transparent financial habits.',
    },
    personalGrowth: {
      upright:
        'Bridge inspiration and discipline: insight becomes transformative only when paired with consistent daily practice.',
      reversed:
        'Audit where self-doubt or distraction leaks your energy, and reclaim authorship over one meaningful promise to yourself.',
    },
    reflectionQuestion:
      'Which existing strengths or resources am I underusing right now that could move this situation forward?',
    keywords: {
      upright: ['Resourcefulness', 'Focus', 'Initiative', 'Skill', 'Manifestation'],
      reversed: ['Scattered Energy', 'Self-Doubt', 'Unfinished Plans', 'Mixed Signals', 'Untapped Skill'],
    },
    yesNo: {
      upright: {
        answer: 'Yes',
        reason: 'The Magician upright affirms that you have the capability and focus to turn this intention into reality.',
      },
      reversed: {
        answer: 'Unclear – Reflect Further',
        reason: 'Reversed, The Magician suggests clarifying motives, tightening plans, or spotting missing facts before answering definitively.',
      },
    },
    relatedCardSlugs: ['the-fool', 'the-chariot', 'ace-of-pentacles'],
    faqs: [
      {
        question: 'What is the core message of The Magician?',
        answer:
          'The Magician highlights personal agency—recognizing that you already hold the skills and clarity needed to take meaningful action.',
      },
      {
        question: 'Why does The Magician have all four Tarot suits on the table?',
        answer:
          'The Wand, Cup, Sword, and Pentacle symbolize aligning willpower, emotion, intellect, and practical effort toward one coherent goal.',
      },
      {
        question: 'What should I reflect on when The Magician appears reversed?',
        answer:
          'Check whether distraction, self-doubt, or unclear communication is keeping a promising idea from taking real shape.',
      },
    ],
  },
  {
    id: 'major-02-the-high-priestess',
    slug: 'the-high-priestess',
    name: 'The High Priestess',
    number: 2,
    romanNumeral: 'II',
    arcana: 'Major Arcana',
    suit: null,
    element: 'Water',
    astrologyAssociation: 'Moon · Quiet Intuition & Depth',
    artworkMotif: 'high-priestess-moon',
    shortDescription:
      'Deep listening, quiet inner wisdom, and honoring what unfolds beneath surface appearances.',
    symbolism:
      'Seated calmly between contrasting twin pillars with a crescent moon at her feet and a partially veiled scroll in her hands, she embodies stillness, discernment, and knowledge earned through patience.',
    uprightMeaning:
      'The High Priestess invites you to slow down before forcing an answer. Important context is still maturing beneath the surface; quiet observation, journaling, and trusting calm inner discernment will reveal more than restless action.',
    reversedMeaning:
      'Reversed, The High Priestess suggests drowning out your own inner voice with external noise, rushing past subtle red flags, or keeping feelings locked away when gentle honesty would help.',
    loveMeaning: {
      upright:
        'A quiet, emotionally nuanced phase where deep listening and patience matter more than grand gestures. Allow trust to deepen organically without pushing for premature labels.',
      reversed:
        'Emotional distance, unspoken assumptions, or ignoring your quiet gut sense about compatibility. Create calm space for sincere, unhurried honesty.',
    },
    careerMeaning: {
      upright:
        'Observe office dynamics carefully, protect confidential plans while they mature, and rely on deep research before announcing your next move.',
      reversed:
        'Information gaps or acting on surface gossip instead of verified facts. Ask thoughtful questions and wait until the full picture settles.',
    },
    financeMeaning: {
      upright:
        'Keep financial plans private and review every detail thoroughly before signing agreements. Patience prevents costly oversight.',
      reversed:
        'Hidden fees, unclear terms, or avoiding looking closely at statements. Bring quiet transparency to your accounts before making commitments.',
    },
    personalGrowth: {
      upright:
        'Honor silence as an active practice. Clarity often arrives the moment you stop demanding immediate certainty.',
      reversed:
        'Reconnect with your own values instead of outsourcing decisions solely to louder opinions around you.',
    },
    reflectionQuestion:
      'What quiet truth do I already sense about this situation when external noise settles down?',
    keywords: {
      upright: ['Intuition', 'Stillness', 'Discernment', 'Subtle Insight', 'Patience'],
      reversed: ['Ignoring Intuition', 'Hidden Details', 'Surface Noise', 'Withheld Feelings', 'Impatience'],
    },
    yesNo: {
      upright: {
        answer: 'Unclear – Reflect Further',
        reason: 'The High Priestess signifies unfolding information beneath the surface; pause and observe rather than forcing a yes or no.',
      },
      reversed: {
        answer: 'Maybe / Wait',
        reason: 'Reversed, she warns that key facts or inner clarity are still obscured—wait until the mist clears.',
      },
    },
    relatedCardSlugs: ['the-moon', 'the-hermit', 'queen-of-cups'],
    faqs: [
      {
        question: 'Why does The High Priestess often suggest waiting?',
        answer:
          'Because her archetype represents receptive wisdom—some answers become clear only after we stop pushing and observe carefully.',
      },
      {
        question: 'How does The High Priestess differ from The Moon?',
        answer:
          'The High Priestess represents serene, grounded intuition, whereas The Moon highlights emotional uncertainty, vivid imagination, or navigating fog.',
      },
      {
        question: 'What does The High Priestess mean in a Yes/No spread?',
        answer:
          'She typically points to Unclear – Reflect Further because not every variable is visible yet.',
      },
    ],
  },
  {
    id: 'major-03-the-empress',
    slug: 'the-empress',
    name: 'The Empress',
    number: 3,
    romanNumeral: 'III',
    arcana: 'Major Arcana',
    suit: null,
    element: 'Earth',
    astrologyAssociation: 'Venus · Abundance & Creative Nurture',
    artworkMotif: 'empress-botanical',
    shortDescription:
      'Warmth, creative fertility, sensory beauty, and steady nourishment that helps ideas and bonds flourish.',
    symbolism:
      'Crowned with twelve stars amid ripe botanical abundance and flowing water, The Empress celebrates organic growth, heartfelt generosity, and harmony with life’s natural rhythms.',
    uprightMeaning:
      'The Empress radiates fertile growth, comfort, and creative vitality. Tend patiently to the projects, relationships, and body routines you want to thrive—warmth and consistent nourishment yield rich harvests.',
    reversedMeaning:
      'Reversed, The Empress points to creative depletion, pouring care into everyone else while neglecting yourself, or feeling stifled by over-controlling habits. Rest and self-nourishment restore your flow.',
    loveMeaning: {
      upright:
        'Affection, emotional generosity, and creating a welcoming, comforting home or shared rhythm together. Love thrives through warmth, kindness, and attentive presence.',
      reversed:
        'Over-giving until resentment builds, or expecting a partner to fill every emotional need. Re-establish healthy self-care and balanced reciprocity.',
    },
    careerMeaning: {
      upright:
        'A fertile season for creative work, mentoring, design, hospitality, and nurturing projects from concept into thriving reality.',
      reversed:
        'Creative block or burnout from over-extending without replenishment. Step back to refine your process and protect restorative time.',
    },
    financeMeaning: {
      upright:
        'Steady material comfort, wise appreciation of quality, and investments that grow gradually when well cared for.',
      reversed:
        'Comfort spending to soothe stress, or neglecting practical upkeep. Return to intentional stewardship and simple pleasures.',
    },
    personalGrowth: {
      upright:
        'Embrace pleasure, nature, rest, and artistry as vital nourishment rather than luxuries earned only after exhaustion.',
      reversed:
        'Notice where you nurture others effortlessly yet struggle to receive care yourself.',
    },
    reflectionQuestion:
      'What in my life—or within myself—will flourish most if I offer it steady patience and genuine warmth?',
    keywords: {
      upright: ['Abundance', 'Nurture', 'Creativity', 'Warmth', 'Vitality'],
      reversed: ['Creative Fatigue', 'Self-Neglect', 'Over-Giving', 'Stagnation', 'Dependence'],
    },
    yesNo: {
      upright: {
        answer: 'Yes',
        reason: 'The Empress upright brings fertile, supportive energy that favors organic growth and positive outcomes.',
      },
      reversed: {
        answer: 'Maybe / Wait',
        reason: 'Reversed, she suggests replenishing your own energy and resolving imbalance before expanding further.',
      },
    },
    relatedCardSlugs: ['the-emperor', 'nine-of-pentacles', 'queen-of-pentacles'],
    faqs: [
      {
        question: 'Does The Empress always mean pregnancy?',
        answer:
          'No. While she symbolizes fertility in the broadest sense, The Empress most often reflects creative projects, emotional warmth, prosperity, and self-care.',
      },
      {
        question: 'How does The Empress complement The Emperor?',
        answer:
          'The Empress brings organic nurture, receptivity, and creative flow, while The Emperor provides structure, boundaries, and steady leadership.',
      },
      {
        question: 'What is the guidance of The Empress reversed?',
        answer:
          'It invites you to stop depleting yourself for others and restore your own creative, physical, and emotional wellbeing.',
      },
    ],
  },
  {
    id: 'major-04-the-emperor',
    slug: 'the-emperor',
    name: 'The Emperor',
    number: 4,
    romanNumeral: 'IV',
    arcana: 'Major Arcana',
    suit: null,
    element: 'Fire',
    astrologyAssociation: 'Aries · Structure, Authority & Stability',
    artworkMotif: 'emperor-throne',
    shortDescription:
      'Principled leadership, dependable structure, clear boundaries, and long-term architectural thinking.',
    symbolism:
      'Seated firmly upon a stone throne carved with ram motifs, holding a scepter and orb against rugged mountain peaks, The Emperor embodies order, protective stewardship, and earned authority.',
    uprightMeaning:
      'The Emperor calls for clear structure, steady discipline, and calm accountability. Establishing reliable systems, honoring commitments, and setting fair boundaries will stabilize this situation and earn lasting respect.',
    reversedMeaning:
      'Reversed, The Emperor cautions against rigidity, micromanagement, or avoiding responsibility when decisive leadership is needed. True strength stays flexible enough to listen.',
    loveMeaning: {
      upright:
        'Dependability, protective care, and building a relationship on clear commitments and mutual respect. Actions and follow-through speak louder than dramatic promises.',
      reversed:
        'Power struggles, stubbornness, or difficulty showing emotional vulnerability. Soften control so partnership feels collaborative rather than hierarchical.',
    },
    careerMeaning: {
      upright:
        'Strong momentum for leadership roles, strategic planning, organizing teams, and establishing durable processes that stand the test of time.',
      reversed:
        'Friction with authority, rigid workflows, or hesitation to set firm professional boundaries. Lead with fairness rather than sheer control.',
    },
    financeMeaning: {
      upright:
        'Disciplined financial planning, long-term asset building, and structured budgets create lasting material security.',
      reversed:
        'Disorganized records or overly controlling anxiety around money. Build a clear, practical financial framework you can review calmly.',
    },
    personalGrowth: {
      upright:
        'Build supportive routines that protect your time and values; self-discipline is a form of self-respect.',
      reversed:
        'Examine whether insisting on total control is masking a fear of vulnerability or uncertainty.',
    },
    reflectionQuestion:
      'Where would clearer structure, calm boundaries, or steady follow-through bring immediate peace of mind?',
    keywords: {
      upright: ['Structure', 'Leadership', 'Stability', 'Boundaries', 'Accountability'],
      reversed: ['Rigidity', 'Control Issues', 'Inconsistency', 'Stubbornness', 'Lack of Structure'],
    },
    yesNo: {
      upright: {
        answer: 'Yes',
        reason: 'The Emperor upright supports a decisive Yes when backed by discipline, clear planning, and responsibility.',
      },
      reversed: {
        answer: 'No',
        reason: 'Reversed, The Emperor signals weak foundations or power friction—stabilize structure before saying yes.',
      },
    },
    relatedCardSlugs: ['the-empress', 'justice', 'king-of-pentacles'],
    faqs: [
      {
        question: 'What does The Emperor represent in daily life?',
        answer:
          'He represents practical organization, personal accountability, healthy boundaries, and making decisions based on sound principles.',
      },
      {
        question: 'Is The Emperor cold in love readings?',
        answer:
          'Not cold—he expresses care through loyalty, consistency, and dependability, though he benefits from balancing structure with emotional warmth.',
      },
      {
        question: 'What does The Emperor reversed warn against?',
        answer:
          'It highlights either excessive rigidity and control or, on the other extreme, a lack of clear structure and follow-through.',
      },
    ],
  },
  {
    id: 'major-05-the-hierophant',
    slug: 'the-hierophant',
    name: 'The Hierophant',
    number: 5,
    romanNumeral: 'V',
    arcana: 'Major Arcana',
    suit: null,
    element: 'Earth',
    astrologyAssociation: 'Taurus · Tradition, Mentorship & Ethics',
    artworkMotif: 'hierophant-keys',
    shortDescription:
      'Time-tested wisdom, ethical mentorship, shared community values, and learning within a respected lineage.',
    symbolism:
      'Twin crossed keys rest before a serene teacher seated between stone columns, symbolizing shared heritage, formal study, and the bridge between enduring principles and lived practice.',
    uprightMeaning:
      'The Hierophant highlights the value of proven methods, principled ethics, and learning from experienced mentors or structured study. Honoring commitments and aligning with trustworthy traditions brings grounded clarity.',
    reversedMeaning:
      'Reversed, The Hierophant invites thoughtful questioning of inherited rules that no longer fit your authentic path. Distinguish timeless wisdom from outdated conformity.',
    loveMeaning: {
      upright:
        'Shared cultural values, family harmony, ethical loyalty, and sincere long-term commitment. Open dialogue about traditions and life principles strengthens mutual respect.',
      reversed:
        'Navigating differences in family expectations or unconventional relationship styles. Honor your genuine values while communicating kindly with loved ones.',
    },
    careerMeaning: {
      upright:
        'Formal certifications, mentorship, institutional collaboration, and mastering established standards position you for steady advancement.',
      reversed:
        'Outgrowing rigid corporate norms or seeking a more independent approach. Innovate thoughtfully without discarding core craftsmanship.',
    },
    financeMeaning: {
      upright:
        'Conservative, well-tested financial institutions, disciplined savings plans, and seeking advice from accredited professionals.',
      reversed:
        'Questioning conventional assumptions about money and exploring modern tools—while still verifying credibility carefully.',
    },
    personalGrowth: {
      upright:
        'Deepen your roots through structured study, spiritual reflection, or sharing what you have learned with others.',
      reversed:
        'Test inherited beliefs against your lived conscience so your values belong genuinely to you.',
    },
    reflectionQuestion:
      'Which traditions or mentors genuinely support my growth, and which assumptions am I ready to examine anew?',
    keywords: {
      upright: ['Wisdom', 'Tradition', 'Mentorship', 'Ethics', 'Shared Values'],
      reversed: ['Independent Path', 'Questioning Norms', 'Rigid Dogma', 'Unconventional Choice', 'Personal Truth'],
    },
    yesNo: {
      upright: {
        answer: 'Yes',
        reason: 'The Hierophant upright supports choices aligned with integrity, proven methods, and trustworthy counsel.',
      },
      reversed: {
        answer: 'Maybe / Wait',
        reason: 'Reversed, this card advises weighing traditional expectations against your personal truth before deciding.',
      },
    },
    relatedCardSlugs: ['the-hermit', 'justice', 'three-of-pentacles'],
    faqs: [
      {
        question: 'Does The Hierophant always mean marriage?',
        answer:
          'Not always—while it can point to formal commitment, it more broadly reflects shared values, ethical integrity, education, and trusted mentorship.',
      },
      {
        question: 'What does The Hierophant reversed mean?',
        answer:
          'It invites healthy independence—evaluating whether a rule or expectation genuinely serves you or is simply habit.',
      },
      {
        question: 'How does The Hierophant guide career decisions?',
        answer:
          'It favors structured learning, accreditation, respected mentors, and building on proven foundations.',
      },
    ],
  },
  {
    id: 'major-06-the-lovers',
    slug: 'the-lovers',
    name: 'The Lovers',
    number: 6,
    romanNumeral: 'VI',
    arcana: 'Major Arcana',
    suit: null,
    element: 'Air',
    astrologyAssociation: 'Gemini · Heartfelt Choice & Alignment',
    artworkMotif: 'lovers-sun-choice',
    shortDescription:
      'Authentic union, value-aligned choices, mutual vulnerability, and choosing with both heart and conscience.',
    symbolism:
      'Two figures stand openly beneath a radiant solar blessing, framed by flourishing botanicals—representing honest partnership, harmonic polarity, and the pivotal power of conscious choice.',
    uprightMeaning:
      'The Lovers speaks both to meaningful human connection and to an important alignment of values. Whether navigating a relationship or a personal crossroads, choose the path that honors who you truly are rather than mere convenience.',
    reversedMeaning:
      'Reversed, The Lovers reveals inner conflict, misalignment between words and values, or reluctance to make a clear choice. Honest self-inquiry restores harmony before external compromise can work.',
    loveMeaning: {
      upright:
        'Deep resonance, open-hearted affection, and choosing one another deliberately through honest communication and shared values.',
      reversed:
        'Mixed priorities, unresolved tension, or feeling pulled in two directions. Gentle, transparent dialogue helps clarify whether expectations truly align.',
    },
    careerMeaning: {
      upright:
        'A harmonious partnership, collaborative alliance, or deciding between two paths by choosing the work that matches your core principles.',
      reversed:
        'Value friction in a workplace or hesitation at a fork in the road. Clarify your non-negotiables before committing to a collaboration.',
    },
    financeMeaning: {
      upright:
        'Shared financial transparency and spending choices that genuinely reflect what matters most to your life and household.',
      reversed:
        'Short-term temptation conflicting with long-term goals, or differing money philosophies needing open discussion.',
    },
    personalGrowth: {
      upright:
        'Integrate mind and heart so your daily commitments reflect your deepest values without inner division.',
      reversed:
        'Heal self-criticism and stop postponing a decision that your conscience already recognizes.',
    },
    reflectionQuestion:
      'Which choice before me feels most honest to my core values—not merely easiest in the moment?',
    keywords: {
      upright: ['Alignment', 'Choice', 'Harmony', 'Mutual Care', 'Authenticity'],
      reversed: ['Inner Conflict', 'Misalignment', 'Indecision', 'Imbalance', 'Crossroads'],
    },
    yesNo: {
      upright: {
        answer: 'Yes',
        reason: 'The Lovers upright affirms heartfelt harmony and a sincere, value-aligned choice.',
      },
      reversed: {
        answer: 'Unclear – Reflect Further',
        reason: 'Reversed, The Lovers signals inner division or competing priorities—resolve your values first.',
      },
    },
    relatedCardSlugs: ['two-of-cups', 'temperance', 'ten-of-cups'],
    faqs: [
      {
        question: 'Is The Lovers only about romantic relationships?',
        answer:
          'No. Although it celebrates deep connection, The Lovers equally represents pivotal personal choices and aligning actions with core ethics.',
      },
      {
        question: 'Does drawing The Lovers guarantee a soulmate or marriage?',
        answer:
          'No Tarot card guarantees a specific outcome; The Lovers highlights mutual openness, shared values, and conscious commitment.',
      },
      {
        question: 'What does The Lovers reversed advise?',
        answer:
          'It encourages pausing to resolve inner hesitation or mismatched expectations through clear, respectful honesty.',
      },
    ],
  },
  {
    id: 'major-07-the-chariot',
    slug: 'the-chariot',
    name: 'The Chariot',
    number: 7,
    romanNumeral: 'VII',
    arcana: 'Major Arcana',
    suit: null,
    element: 'Water',
    astrologyAssociation: 'Cancer · Directed Will & Momentum',
    artworkMotif: 'chariot-stars',
    shortDescription:
      'Focused determination, harnessing opposing impulses, and moving purposefully through obstacles.',
    symbolism:
      'A poised charioteer steers twin contrasting guardians beneath a starlit canopy without harsh force—illustrating victory achieved through self-mastery, poise, and unwavering direction.',
    uprightMeaning:
      'The Chariot brings forward momentum earned through focus and emotional composure. By steering competing priorities toward one clear destination, you can move past hesitation and achieve measurable progress.',
    reversedMeaning:
      'Reversed, The Chariot signals spinning wheels, competing distractions, or pushing forcefully without a clear map. Pause, realign your direction, and release battles that drain your steering power.',
    loveMeaning: {
      upright:
        'Intentional progress in a relationship—working together toward shared milestones, travel, or overcoming distance through steady commitment.',
      reversed:
        'Moving at mismatched paces or letting impatience steer sensitive conversations. Slow down so both people feel heard along the journey.',
    },
    careerMeaning: {
      upright:
        'Strong drive, project breakthroughs, and well-earned recognition when you stay disciplined and refuse to be sidetracked by minor friction.',
      reversed:
        'Scattered objectives, burnout from over-driving, or lack of clear direction. Re-establish your top priority before accelerating.',
    },
    financeMeaning: {
      upright:
        'Purposeful progress toward a concrete financial goal—such as debt reduction, vehicle or home savings, or structured growth.',
      reversed:
        'Hasty financial decisions or loss of tracking. Tighten your roadmap before committing to major purchases.',
    },
    personalGrowth: {
      upright:
        'Direct your emotions constructively rather than suppressing them; focus turns scattered energy into real movement.',
      reversed:
        'Check whether you are chasing speed for its own sake instead of traveling toward a destination you truly want.',
    },
    reflectionQuestion:
      'Which two competing pulls in my life need clear direction so I can move forward calmly?',
    keywords: {
      upright: ['Determination', 'Momentum', 'Self-Mastery', 'Progress', 'Direction'],
      reversed: ['Scattered Drive', 'Stalled Momentum', 'Impatience', 'Loss of Focus', 'Detour'],
    },
    yesNo: {
      upright: {
        answer: 'Yes',
        reason: 'The Chariot upright signals strong forward momentum and victory through focused effort.',
      },
      reversed: {
        answer: 'Maybe / Wait',
        reason: 'Reversed, The Chariot warns of misaligned direction—regain clarity and steadiness before moving ahead.',
      },
    },
    relatedCardSlugs: ['strength', 'six-of-wands', 'knight-of-wands'],
    faqs: [
      {
        question: 'What is the secret to The Chariot’s success?',
        answer:
          'Integrating opposing feelings or priorities through calm focus rather than trying to overpower obstacles with brute stress.',
      },
      {
        question: 'Does The Chariot signify travel?',
        answer:
          'Often it reflects forward movement—whether physical relocation, a journey, or decisive progress on an important goal.',
      },
      {
        question: 'How should I respond to The Chariot reversed?',
        answer:
          'Ease off the accelerator briefly, verify your true destination, and remove distractions that pull you off course.',
      },
    ],
  },
  {
    id: 'major-08-strength',
    slug: 'strength',
    name: 'Strength',
    number: 8,
    romanNumeral: 'VIII',
    arcana: 'Major Arcana',
    suit: null,
    element: 'Fire',
    astrologyAssociation: 'Leo · Gentle Courage & Inner Resilience',
    artworkMotif: 'strength-lion-infinity',
    shortDescription:
      'Quiet courage, compassionate self-regulation, and mastering fierce emotions through patience rather than force.',
    symbolism:
      'A serene figure crowned with the infinity lemniscate gently calms a powerful lion—showing that enduring resilience arises from empathy, steadiness, and warmth rather than harsh domination.',
    uprightMeaning:
      'Strength affirms your inner resilience and grace under pressure. Approach challenging people, habits, or fears with calm patience and warm firmness; gentle consistency will achieve what anger or force cannot.',
    reversedMeaning:
      'Reversed, Strength points to temporary self-doubt, emotional fatigue, or reacting impulsively when patience runs thin. Treat yourself with compassion and rebuild inner reserves steadily.',
    loveMeaning: {
      upright:
        'Patience, emotional maturity, and tender reassurance allow love to weather difficult moments with dignity and deeper intimacy.',
      reversed:
        'Insecurity, defensiveness, or feeling emotionally stretched thin. Practice calm self-soothing before engaging in vulnerable discussions.',
    },
    careerMeaning: {
      upright:
        'Graceful leadership, poise during high-stakes tasks, and earning influence through empathy, steadiness, and quiet confidence.',
      reversed:
        'Underestimating your abilities or letting workplace pressure trigger frustration. Pace your energy and acknowledge progress already made.',
    },
    financeMeaning: {
      upright:
        'Calm, patient self-control with spending and steady confidence in navigating long-term financial commitments.',
      reversed:
        'Emotional spending or anxiety over slow progress. Return to gentle, sustainable daily habits rather than extreme austerity.',
    },
    personalGrowth: {
      upright:
        'Befriend your strong emotions instead of shaming them; compassion transforms raw intensity into grounded courage.',
      reversed:
        'Rest is part of resilience—do not confuse exhaustion with personal weakness.',
    },
    reflectionQuestion:
      'How would this situation shift if I met it with calm patience and steady compassion rather than tension?',
    keywords: {
      upright: ['Inner Courage', 'Compassion', 'Resilience', 'Patience', 'Grace'],
      reversed: ['Self-Doubt', 'Emotional Fatigue', 'Impatience', 'Low Confidence', 'Guardedness'],
    },
    yesNo: {
      upright: {
        answer: 'Yes',
        reason: 'Strength upright affirms quiet courage, resilience, and steady capability to succeed.',
      },
      reversed: {
        answer: 'Maybe / Wait',
        reason: 'Reversed, Strength encourages restoring your confidence and emotional steadiness before proceeding.',
      },
    },
    relatedCardSlugs: ['the-chariot', 'temperance', 'queen-of-wands'],
    faqs: [
      {
        question: 'How is Strength different from brute willpower?',
        answer:
          'Tarot’s Strength celebrates soft power—patience, empathy, emotional poise, and steady perseverance over harsh force.',
      },
      {
        question: 'What does Strength mean in a relationship reading?',
        answer:
          'It highlights kindness during friction, mutual patience, and showing up with calm emotional security.',
      },
      {
        question: 'Why does Strength reversed mention rest?',
        answer:
          'Because confidence often dips simply when you are depleted; gentle recovery restores clarity.',
      },
    ],
  },
  {
    id: 'major-09-the-hermit',
    slug: 'the-hermit',
    name: 'The Hermit',
    number: 9,
    romanNumeral: 'IX',
    arcana: 'Major Arcana',
    suit: null,
    element: 'Earth',
    astrologyAssociation: 'Virgo · Solitude, Wisdom & Lantern Clarity',
    artworkMotif: 'hermit-lantern',
    shortDescription:
      'Intentional solitude, honest self-inquiry, and illuminating the next step through quiet wisdom.',
    symbolism:
      'A cloaked seeker stands atop a quiet mountain holding a six-pointed star lantern—showing that inner truth lights only the immediate step ahead, yet that light is wholly trustworthy.',
    uprightMeaning:
      'The Hermit invites purposeful stepping back from external rush so you can hear your own counsel clearly. Reflection, study, and thoughtful solitude now produce wisdom that prevents unnecessary detours later.',
    reversedMeaning:
      'Reversed, The Hermit cautions against slipping from healthy solitude into lonely withdrawal, or refusing helpful counsel when fresh connection would lift your perspective.',
    loveMeaning: {
      upright:
        'A thoughtful pause to understand your emotional needs, honor personal space within a relationship, or heal sincerely before opening to new love.',
      reversed:
        'Unnecessary isolation, shutting out a caring partner, or fearing vulnerability. Reach out gently when solitude begins to feel heavy.',
    },
    careerMeaning: {
      upright:
        'Deep independent work, research, mentoring, or reassessing whether your current career path genuinely aligns with your sense of purpose.',
      reversed:
        'Working in an unproductive silo or resisting collaborative feedback. Invite one trusted peer or mentor into the conversation.',
    },
    financeMeaning: {
      upright:
        'Mindful simplicity, auditing expenses quietly, and prioritizing meaningful security over status-driven spending.',
      reversed:
        'Avoiding financial review out of stress, or being overly fearful when balanced planning is enough.',
    },
    personalGrowth: {
      upright:
        'Give yourself permission to step away from noise; your clearest answers grow in unhurried stillness.',
      reversed:
        'Balance introspection with warm community so wisdom stays connected to everyday life.',
    },
    reflectionQuestion:
      'What becomes unmistakably clear when I step back from everyone else’s timeline and listen to my own wisdom?',
    keywords: {
      upright: ['Introspection', 'Wisdom', 'Solitude', 'Inner Guidance', 'Clarity'],
      reversed: ['Isolation', 'Avoidance', 'Restlessness', 'Resisting Advice', 'Over-Withdrawal'],
    },
    yesNo: {
      upright: {
        answer: 'Maybe / Wait',
        reason: 'The Hermit upright advises stepping back for quiet reflection and deeper discernment before committing.',
      },
      reversed: {
        answer: 'No',
        reason: 'Reversed, The Hermit indicates that withdrawal or unanswered doubts make this an unwise moment to force a yes.',
      },
    },
    relatedCardSlugs: ['the-high-priestess', 'four-of-swords', 'the-hanged-man'],
    faqs: [
      {
        question: 'Is The Hermit a lonely card?',
        answer:
          'Upright, The Hermit represents chosen, restorative solitude—time to think deeply and reconnect with purpose—not painful loneliness.',
      },
      {
        question: 'What does The Hermit suggest in a love reading?',
        answer:
          'It encourages honest self-understanding and healthy space so love grows from emotional maturity rather than haste.',
      },
      {
        question: 'Why does The Hermit map to Maybe / Wait in Yes/No readings?',
        answer:
          'Because his archetype values careful reflection and timing over rushing into an immediate decision.',
      },
    ],
  },
  {
    id: 'major-10-wheel-of-fortune',
    slug: 'wheel-of-fortune',
    name: 'Wheel of Fortune',
    number: 10,
    romanNumeral: 'X',
    arcana: 'Major Arcana',
    suit: null,
    element: 'Fire',
    astrologyAssociation: 'Jupiter · Cycles, Timing & Turning Points',
    artworkMotif: 'wheel-cycles',
    shortDescription:
      'Turning seasons, timely shifts, and finding a calm center while life’s larger cycles evolve.',
    symbolism:
      'An ornate wheel inscribed with celestial and elemental symbols turns steadily in the sky—reminding us that highs and lows alike are temporary phases in a wider rhythm.',
    uprightMeaning:
      'The Wheel of Fortune signals a noticeable turning of the tide. Circumstances are shifting into a new phase; stay agile, notice timely openings, and anchor yourself in steady character even as external conditions change.',
    reversedMeaning:
      'Reversed, the Wheel points to temporary delays, resisting an inevitable transition, or repeating a familiar cycle until its core lesson is recognized.',
    loveMeaning: {
      upright:
        'A refreshing shift in relationship rhythm, timely meetings, or moving together into a brighter chapter after a stagnant period.',
      reversed:
        'Repeating old communication loops or clinging to how a relationship used to be instead of adapting honestly to the present.',
    },
    careerMeaning: {
      upright:
        'Fortunate timing, unexpected openings, or organizational shifts that create room for growth if you stay prepared and adaptable.',
      reversed:
        'Temporary delays or shifts outside your control. Focus on skills and relationships you can steady while timing turns.',
    },
    financeMeaning: {
      upright:
        'A welcome turn in financial flow or a timely opportunity—wise stewardship during upswings prepares you gracefully for quieter cycles.',
      reversed:
        'Fluctuations or unexpected expenses reminding you to keep resilient buffers rather than relying on short-term luck.',
    },
    personalGrowth: {
      upright:
        'Embrace impermanence gracefully: stay humble in good seasons and hopeful in lean ones.',
      reversed:
        'Spot the recurring pattern that keeps returning and choose one genuinely new response.',
    },
    reflectionQuestion:
      'What cycle is turning in my life right now, and how can I stay centered while welcoming constructive change?',
    keywords: {
      upright: ['Turning Point', 'Cycles', 'Timely Shift', 'Adaptability', 'Opportunity'],
      reversed: ['Delays', 'Resistance to Change', 'Repeating Cycles', 'Unpredictable Timing', 'Recalibration'],
    },
    yesNo: {
      upright: {
        answer: 'Yes',
        reason: 'The Wheel of Fortune upright signals favorable momentum and a timely turning point supporting progress.',
      },
      reversed: {
        answer: 'Maybe / Wait',
        reason: 'Reversed, the Wheel indicates shifting timing or unresolved cycles—wait for steadier footing.',
      },
    },
    relatedCardSlugs: ['the-world', 'the-star', 'eight-of-wands'],
    faqs: [
      {
        question: 'Does Wheel of Fortune mean everything is left to luck?',
        answer:
          'No. It highlights timing and larger life cycles, reminding you that preparedness and adaptability shape how well you meet each turn.',
      },
      {
        question: 'What does Wheel of Fortune reversed mean?',
        answer:
          'It often flags a recurring pattern or short delay inviting you to respond differently instead of resisting change.',
      },
      {
        question: 'How does Wheel of Fortune guide career choices?',
        answer:
          'Stay nimble and ready to step through emerging opportunities while keeping your core skills sharp.',
      },
    ],
  },
  {
    id: 'major-11-justice',
    slug: 'justice',
    name: 'Justice',
    number: 11,
    romanNumeral: 'XI',
    arcana: 'Major Arcana',
    suit: null,
    element: 'Air',
    astrologyAssociation: 'Libra · Fairness, Truth & Accountability',
    artworkMotif: 'justice-scales-sword',
    shortDescription:
      'Balanced judgment, clear truth, ethical cause-and-effect, and fair alignment between words and deeds.',
    symbolism:
      'Holding balanced golden scales in one hand and an upright double-edged sword in the other, Justice signifies clear-eyed impartiality, accountability, and decisions weighed with integrity.',
    uprightMeaning:
      'Justice calls for objective honesty, fair agreements, and taking clear ownership of cause and effect. Weigh facts calmly without bias, honor your word, and trust that transparent integrity brings lasting equilibrium.',
    reversedMeaning:
      'Reversed, Justice flags unexamined bias, one-sided arrangements, or avoiding an uncomfortable truth. Restore fairness by examining your own role honestly before judging others.',
    loveMeaning: {
      upright:
        'Balanced give-and-take, honest communication, and treating one another with consistent fairness and dignity.',
      reversed:
        'Score-keeping, unspoken resentment, or uneven emotional effort. Address imbalances directly and kindly rather than letting them fester.',
    },
    careerMeaning: {
      upright:
        'Fair evaluations, clear contracts, ethical leadership, and outcomes that closely mirror the diligence you have invested.',
      reversed:
        'Unclear agreements, workplace bias, or overlooking essential documentation. Put expectations in writing and review terms carefully.',
    },
    financeMeaning: {
      upright:
        'Balanced ledgers, fair settlements, and clean legal or tax compliance. Transparency protects your financial peace.',
      reversed:
        'Overlooked obligations or lopsided terms. Audit agreements closely before signing or lending.',
    },
    personalGrowth: {
      upright:
        'Practice radical honesty with yourself; alignment between values and actions generates deep serenity.',
      reversed:
        'Notice where self-justification softens accountability, and gently return to clear truth.',
    },
    reflectionQuestion:
      'If I viewed this situation from an impartial, fair-minded perspective, what truth would stand out immediately?',
    keywords: {
      upright: ['Fairness', 'Truth', 'Balance', 'Accountability', 'Clarity'],
      reversed: ['Imbalance', 'Bias', 'Avoided Truth', 'Unclear Terms', 'Unfairness'],
    },
    yesNo: {
      upright: {
        answer: 'Yes',
        reason: 'Justice upright favors a fair, balanced Yes whenever your path is grounded in honesty and sound preparation.',
      },
      reversed: {
        answer: 'No',
        reason: 'Reversed, Justice points to imbalance or missing accountability—correct the terms before moving forward.',
      },
    },
    relatedCardSlugs: ['the-emperor', 'six-of-pentacles', 'king-of-swords'],
    faqs: [
      {
        question: 'Does Justice always refer to legal matters?',
        answer:
          'While it can accompany contracts or formal decisions, Justice most often concerns personal honesty, ethical balance, and fair reciprocity.',
      },
      {
        question: 'What does Justice mean in a love spread?',
        answer:
          'It highlights equal partnership, mutual accountability, and communicating truthfully without hidden agendas.',
      },
      {
        question: 'How should I work with Justice reversed?',
        answer:
          'Check for blind spots, clarify expectations openly, and make sure both sides of a situation are weighed fairly.',
      },
    ],
  },
  {
    id: 'major-12-the-hanged-man',
    slug: 'the-hanged-man',
    name: 'The Hanged Man',
    number: 12,
    romanNumeral: 'XII',
    arcana: 'Major Arcana',
    suit: null,
    element: 'Water',
    astrologyAssociation: 'Neptune · Perspective Shift & Sacred Pause',
    artworkMotif: 'hanged-man-halo',
    shortDescription:
      'Intentional pause, seeing a familiar dilemma from an entirely fresh angle, and releasing unproductive struggle.',
    symbolism:
      'Suspended serenely upside-down with a radiant golden halo around his head, The Hanged Man demonstrates that willing surrender of urgency unlocks insight invisible to hurried eyes.',
    uprightMeaning:
      'The Hanged Man counsels a deliberate pause rather than pushing harder against a locked door. Stepping back to invert your assumptions will reveal a creative solution that impatience would overlook.',
    reversedMeaning:
      'Reversed, The Hanged Man points to feeling stuck in endless postponement—or resisting a necessary letting-go. Ask whether waiting is still serving wisdom or simply delaying an obvious choice.',
    loveMeaning: {
      upright:
        'A reflective pause that invites empathy—stepping into your partner’s viewpoint or letting go of rigid expectations around timing.',
      reversed:
        'Lingering in relationship limbo or making one-sided sacrifices that quietly drain you. Clarify what healthy reciprocity looks like.',
    },
    careerMeaning: {
      upright:
        'A temporary lull offers valuable space to rethink strategy, learn an unconventional approach, or reconsider long-term direction.',
      reversed:
        'Stalling on a decision out of habit or remaining in an unrewarding holding pattern. Identify one concrete action that breaks inertia.',
    },
    financeMeaning: {
      upright:
        'Hold major transactions temporarily and view your budget through fresh priorities—delayed gratification may prove wiser.',
      reversed:
        'Indecision causing missed value or clinging to a sunken expense. Review the numbers objectively and release what no longer serves.',
    },
    personalGrowth: {
      upright:
        'Wisdom sometimes requires stillness; not every pause is failure—many pauses are preparation.',
      reversed:
        'Distinguish mindful patience from fearful stagnation, and reclaim gentle movement.',
    },
    reflectionQuestion:
      'How would this challenge look if I completely inverted my usual assumption about what needs to happen next?',
    keywords: {
      upright: ['New Perspective', 'Pause', 'Letting Go', 'Patience', 'Insight'],
      reversed: ['Stagnation', 'Indecision', 'Needless Delay', 'Resistance', 'Martyrdom'],
    },
    yesNo: {
      upright: {
        answer: 'Maybe / Wait',
        reason: 'The Hanged Man upright explicitly counsels pausing to gain a fresh perspective before acting.',
      },
      reversed: {
        answer: 'No',
        reason: 'Reversed, The Hanged Man signals stagnation or misaligned sacrifice—do not push forward on current terms.',
      },
    },
    relatedCardSlugs: ['the-hermit', 'four-of-swords', 'temperance'],
    faqs: [
      {
        question: 'Is The Hanged Man a bad omen?',
        answer:
          'No. Notice his calm expression and luminous halo—this card symbolizes voluntary pause and breakthrough perspective, not punishment.',
      },
      {
        question: 'Why does The Hanged Man answer Maybe / Wait?',
        answer:
          'Its entire lesson is timing and seeing differently; rushing for an immediate yes or no misses the deeper insight.',
      },
      {
        question: 'What shifts when The Hanged Man appears reversed?',
        answer:
          'It suggests the pause has run its course or that clinging to an old expectation is keeping you unnecessarily stuck.',
      },
    ],
  },
  {
    id: 'major-13-death',
    slug: 'death',
    name: 'Death',
    number: 13,
    romanNumeral: 'XIII',
    arcana: 'Major Arcana',
    suit: null,
    element: 'Water',
    astrologyAssociation: 'Scorpio · Renewal, Closure & Transformation',
    artworkMotif: 'death-dawn-rose',
    shortDescription:
      'Natural closure of an outgrown chapter, shedding what no longer fits, and clearing ground for genuine renewal.',
    symbolism:
      'A white five-petaled rose unfurls against a dark banner while a golden sun rises cleanly between distant towers—depicting transformation, seasonal renewal, and life emerging after closure.',
    uprightMeaning:
      'In Tarot, Death represents symbolic transformation—never literal doom. An outdated phase, habit, or identity has genuinely reached completion; releasing it with dignity creates clean space for a truer beginning.',
    reversedMeaning:
      'Reversed, Death highlights clinging to familiar patterns long after their season has passed, prolonging discomfort through fear of change. Gentle acceptance eases the transition.',
    loveMeaning: {
      upright:
        'Deep evolution within a relationship—outgrowing old patterns to relate more honestly—or closing a chapter gracefully so healthier love can grow.',
      reversed:
        'Holding onto past hurts or resisting necessary growth in how you relate. Honest closure clears emotional air.',
    },
    careerMeaning: {
      upright:
        'Completing a role, pivoting industries, or retiring outdated workflows so a more aligned career stage can begin.',
      reversed:
        'Staying in an outgrown role purely from habit. Acknowledge what has finished and begin preparing your next chapter.',
    },
    financeMeaning: {
      upright:
        'Ending draining expenses, restructuring debt, or transitioning cleanly to a wiser financial model.',
      reversed:
        'Delaying necessary budget changes or holding onto commitments that no longer make sense.',
    },
    personalGrowth: {
      upright:
        'Honor endings as natural seasons of growth—autumn clearing is what prepares the soil for spring.',
      reversed:
        'Ask kindly what fear makes letting go feel hard, and take one small step toward renewal.',
    },
    reflectionQuestion:
      'What chapter, habit, or expectation has naturally finished its work so that something truer can begin?',
    keywords: {
      upright: ['Transformation', 'Closure', 'Renewal', 'Transition', 'Release'],
      reversed: ['Resistance to Change', 'Lingering Past', 'Delayed Closure', 'Fear of Letting Go', 'Stagnation'],
    },
    yesNo: {
      upright: {
        answer: 'No',
        reason: 'Death upright signals that the old form is ending; rather than preserving things as they are, embrace transformation.',
      },
      reversed: {
        answer: 'No',
        reason: 'Reversed, Death shows resistance to needed closure, advising against clinging to the current direction.',
      },
    },
    relatedCardSlugs: ['the-tower', 'judgement', 'ten-of-swords'],
    faqs: [
      {
        question: 'Does the Death Tarot card predict physical death?',
        answer:
          'No. In classical Tarot reading, Death is strictly symbolic—it signifies transition, ending an outgrown phase, and meaningful personal renewal.',
      },
      {
        question: 'Can Death be a positive card in a reading?',
        answer:
          'Yes. Releasing stale habits or exhausting situations often brings deep relief and opens the door to a far healthier season.',
      },
      {
        question: 'What does Death reversed indicate?',
        answer:
          'It suggests a needed transformation is underway internally, but hesitation or nostalgia is slowing the release.',
      },
    ],
  },
  {
    id: 'major-14-temperance',
    slug: 'temperance',
    name: 'Temperance',
    number: 14,
    romanNumeral: 'XIV',
    arcana: 'Major Arcana',
    suit: null,
    element: 'Fire',
    astrologyAssociation: 'Sagittarius · Harmony, Alchemy & Moderation',
    artworkMotif: 'temperance-chalices',
    shortDescription:
      'Graceful balance, patient blending of differences, emotional healing, and sustainable middle-path wisdom.',
    symbolism:
      'A calm winged figure pours luminous water smoothly between two golden cups with one foot on land and one in water—representing steady equilibrium, integration, and healing pacing.',
    uprightMeaning:
      'Temperance brings soothing equilibrium and creative synthesis. Avoid extremes; by blending patience with steady effort and bridging contrasting viewpoints, you create harmony that lasts.',
    reversedMeaning:
      'Reversed, Temperance points to overextension, rushing, or swinging between opposite extremes. Slow your cadence and restore simple daily balance.',
    loveMeaning: {
      upright:
        'Peaceful companionship, patient understanding, and harmonizing two distinct personalities into a supportive, respectful rhythm.',
      reversed:
        'Friction caused by impatience or uneven pacing. Take a calming breath and reconnect around shared tenderness.',
    },
    careerMeaning: {
      upright:
        'Collaborative teamwork, steady craftsmanship, and combining two complementary skills into a distinctive strength.',
      reversed:
        'Work-life imbalance, overwork, or clashing approaches on a team. Recalibrate schedules and expectations before fatigue sets in.',
    },
    financeMeaning: {
      upright:
        'Balanced allocation between saving, enjoying life modestly, and investing steadily without risky extremes.',
      reversed:
        'Swinging between overspending and harsh restriction. Build a sustainable, calm financial rhythm.',
    },
    personalGrowth: {
      upright:
        'Practice the middle path—small, harmonious adjustments transform your wellbeing more reliably than dramatic overhauls.',
      reversed:
        'Notice where urgency or excess is tipping your peace off-center and simplify one daily habit.',
    },
    reflectionQuestion:
      'Where in my life would patience, moderation, and blending opposing needs create immediate calm?',
    keywords: {
      upright: ['Balance', 'Harmony', 'Patience', 'Healing', 'Synthesis'],
      reversed: ['Excess', 'Impatience', 'Imbalance', 'Overextension', 'Friction'],
    },
    yesNo: {
      upright: {
        answer: 'Yes',
        reason: 'Temperance upright supports a harmonious, sustainable Yes achieved through patience and steady balance.',
      },
      reversed: {
        answer: 'Maybe / Wait',
        reason: 'Reversed, Temperance recommends restoring balance and moderation before committing.',
      },
    },
    relatedCardSlugs: ['strength', 'the-star', 'two-of-pentacles'],
    faqs: [
      {
        question: 'What is the core lesson of Temperance?',
        answer:
          'Temperance teaches sustainable harmony—blending passion with patience and uniting contrasting elements calmly.',
      },
      {
        question: 'What does Temperance mean for relationship healing?',
        answer:
          'It reflects patient dialogue, mutual compromise, and steady emotional repair built over time.',
      },
      {
        question: 'How does Temperance reversed guide daily life?',
        answer:
          'It is a gentle reminder to step back from extremes, pace your workload, and protect restorative habits.',
      },
    ],
  },
  {
    id: 'major-15-the-devil',
    slug: 'the-devil',
    name: 'The Devil',
    number: 15,
    romanNumeral: 'XV',
    arcana: 'Major Arcana',
    suit: null,
    element: 'Earth',
    astrologyAssociation: 'Capricorn · Shadow Awareness & Attachments',
    artworkMotif: 'devil-loose-chains',
    shortDescription:
      'Examining unhealthy attachments, seductive illusions of control, and recognizing that the chains are looser than they appear.',
    symbolism:
      'Two figures stand loosely tethered to a dark pedestal—showing that compulsive habits, fear-driven compromises, or over-attachment often persist only until we consciously notice our own freedom to step away.',
    uprightMeaning:
      'The Devil shines an honest spotlight on where attachment, overwork, fear of scarcity, or unhealthy dynamics may be narrowing your freedom. Naming a pattern clearly without shame is the exact moment your power returns.',
    reversedMeaning:
      'Reversed, The Devil is an encouraging emblem of awakening and release—loosening old compulsions, reclaiming healthy boundaries, and choosing self-respect over draining cycles.',
    loveMeaning: {
      upright:
        'Intense attraction paired with a call for awareness: watch for possessiveness, codependency, or repeating patterns that compromise your peace.',
      reversed:
        'Breaking free from unhelpful relationship habits, establishing clearer boundaries, and choosing healthier emotional honesty.',
    },
    careerMeaning: {
      upright:
        'Feeling tied to a draining role solely for status or security, or over-identifying with work stress. Reclaim agency over your boundaries.',
      reversed:
        'Stepping away from toxic expectations, renegotiating unhealthy workloads, and reclaiming professional autonomy.',
    },
    financeMeaning: {
      upright:
        'Watch for impulse debt, status-driven spending, or fear-based hoarding. Choose conscious stewardship over compulsive habits.',
      reversed:
        'A strong turning point for paying down burdensome obligations and breaking unproductive money cycles.',
    },
    personalGrowth: {
      upright:
        'Meet your shadow habits with honest curiosity; recognizing where you hold the key dissolves feelings of powerlessness.',
      reversed:
        'Celebrate every quiet boundary you honor—liberation grows one deliberate choice at a time.',
    },
    reflectionQuestion:
      'Where have I been accepting a limiting habit or expectation as permanent when I actually hold the power to change it?',
    keywords: {
      upright: ['Attachment', 'Shadow Work', 'Temptation', 'Over-Identification', 'Awareness'],
      reversed: ['Liberation', 'Reclaiming Power', 'Breaking Habits', 'Clarity', 'Detachment'],
    },
    yesNo: {
      upright: {
        answer: 'No',
        reason: 'The Devil upright warns of unhealthy attachment, hidden strings, or short-sighted temptation—step back first.',
      },
      reversed: {
        answer: 'Yes',
        reason: 'Reversed, The Devil signals breaking free from limitation and reclaiming healthy personal agency.',
      },
    },
    relatedCardSlugs: ['eight-of-swords', 'the-tower', 'seven-of-cups'],
    faqs: [
      {
        question: 'Is The Devil card evil or cursed?',
        answer:
          'No. In psychological and reflective Tarot, The Devil simply highlights attachments, unhelpful habits, and areas where we can reclaim personal freedom.',
      },
      {
        question: 'Why does The Devil reversed lean toward Yes?',
        answer:
          'Because reversed, it symbolizes loosening limiting chains, gaining clarity, and choosing liberation.',
      },
      {
        question: 'What does The Devil advise in a love reading?',
        answer:
          'It invites honest reflection on boundaries, mutual autonomy, and separating healthy passion from possessiveness.',
      },
    ],
  },
  {
    id: 'major-16-the-tower',
    slug: 'the-tower',
    name: 'The Tower',
    number: 16,
    romanNumeral: 'XVI',
    arcana: 'Major Arcana',
    suit: null,
    element: 'Fire',
    astrologyAssociation: 'Mars · Sudden Insight & Truthful Clearing',
    artworkMotif: 'tower-lightning-crown',
    shortDescription:
      'Sudden breakthrough clarity that topples fragile illusions so stronger, truer foundations can be built.',
    symbolism:
      'A flash of lightning strikes the crown of a rigid stone spire perched on high rock—illustrating how truth clears structures that were built on denial or unsustainable strain.',
    uprightMeaning:
      'The Tower represents an illuminating shake-up that removes what was already unstable. While sudden realizations can feel jarring, honesty now saves years of maintaining something fragile—and leaves solid bedrock for rebuilding.',
    reversedMeaning:
      'Reversed, The Tower suggests sensing that change is overdue while trying to delay disruption—or experiencing a quieter, internal paradigm shift rather than an outer shock.',
    loveMeaning: {
      upright:
        'A candid realization or overdue conversation that clears away polite illusions. Truth spoken with care allows genuine rebuilding—or honest closure.',
      reversed:
        'Avoiding a needed conversation to keep surface calm. Gentle honesty now prevents larger misunderstandings later.',
    },
    careerMeaning: {
      upright:
        'Rapid organizational shifts or a sudden insight that prompts rethinking your career architecture on sturdier values.',
      reversed:
        'Recognizing structural flaws in a plan before they escalate—use this foresight to remodel proactively.',
    },
    financeMeaning: {
      upright:
        'An unexpected expense or wake-up call underscoring the importance of solid emergency reserves and realistic assumptions.',
      reversed:
        'A timely chance to repair weak spots in your budget before outside pressure forces abrupt adjustments.',
    },
    personalGrowth: {
      upright:
        'What falls away was never your true foundation. Stand steady in honesty and rebuild with greater wisdom.',
      reversed:
        'Welcome voluntary inner change before life has to knock louder to get your attention.',
    },
    reflectionQuestion:
      'What fragile assumption or outdated structure in my life would actually feel freeing to replace with clear truth?',
    keywords: {
      upright: ['Breakthrough', 'Sudden Clarity', 'Upheaval', 'Truth', 'Rebuilding'],
      reversed: ['Delayed Change', 'Internal Shift', 'Averting Crisis', 'Resisting Truth', 'Recalibration'],
    },
    yesNo: {
      upright: {
        answer: 'No',
        reason: 'The Tower upright signals unstable foundations or sudden disruption—clear the air and rebuild before saying yes.',
      },
      reversed: {
        answer: 'Unclear – Reflect Further',
        reason: 'Reversed, The Tower indicates unresolved structural tension; examine what needs honest repair first.',
      },
    },
    relatedCardSlugs: ['death', 'the-star', 'ten-of-swords'],
    faqs: [
      {
        question: 'Should I fear drawing The Tower?',
        answer:
          'No. The Tower often represents an “aha” moment of clarity that dismantles an illusion—and it is immediately followed in the deck by The Star’s calm renewal.',
      },
      {
        question: 'What does The Tower reversed mean?',
        answer:
          'It frequently points to an internal realization or a chance to make proactive changes before external disruption occurs.',
      },
      {
        question: 'How does The Tower help in decision-making?',
        answer:
          'It encourages testing whether your plans stand on solid facts rather than wishful assumptions.',
      },
    ],
  },
  {
    id: 'major-17-the-star',
    slug: 'the-star',
    name: 'The Star',
    number: 17,
    romanNumeral: 'XVII',
    arcana: 'Major Arcana',
    suit: null,
    element: 'Air',
    astrologyAssociation: 'Aquarius · Hope, Renewal & Quiet Faith',
    artworkMotif: 'star-celestial-water',
    shortDescription:
      'Gentle renewal after storms, quiet optimism, clarity of purpose, and trusting your guiding light.',
    symbolism:
      'Beneath one luminous eight-pointed star surrounded by seven smaller stars, a serene figure pours clear water into both earth and pool—symbolizing spiritual replenishment, transparency, and enduring hope.',
    uprightMeaning:
      'The Star arrives like clear sky after heavy rain. Your spirit is healing, inspiration is returning, and you can move forward with authentic hope—not naive wishfulness, but grounded faith in steady renewal.',
    reversedMeaning:
      'Reversed, The Star reflects temporary discouragement or losing sight of your deeper why after a tiring stretch. Gentle rest and small daily joys reconnect you with quiet optimism.',
    loveMeaning: {
      upright:
        'Emotional sincerity, soothing trust, and feeling genuinely seen for who you are. Healing warmth softens past guardedness.',
      reversed:
        'Lingering cynicism or comparing your love life against idealized expectations. Return to genuine appreciation and self-kindness.',
    },
    careerMeaning: {
      upright:
        'Purpose-driven work, renewed creative vision, and steady recognition for authentic, thoughtful contributions.',
      reversed:
        'Creative fatigue or doubting your long-term direction. Revisit the parts of your work that genuinely spark meaning.',
    },
    financeMeaning: {
      upright:
        'A calm, hopeful outlook for long-term stability and mindful investment in goals aligned with your values.',
      reversed:
        'Discouragement over slow financial progress. Acknowledge steady gains already achieved and stay consistent.',
    },
    personalGrowth: {
      upright:
        'Allow yourself to heal without rushing; authenticity is your truest compass.',
      reversed:
        'Tend quietly to burnout and remind yourself that temporary clouds never extinguish the stars above them.',
    },
    reflectionQuestion:
      'What quiet hope or sense of purpose feels most healing and authentic to nurture right now?',
    keywords: {
      upright: ['Hope', 'Renewal', 'Inspiration', 'Healing', 'Serenity'],
      reversed: ['Discouragement', 'Low Faith', 'Disconnection', 'Fatigue', 'Self-Doubt'],
    },
    yesNo: {
      upright: {
        answer: 'Yes',
        reason: 'The Star upright offers luminous encouragement, alignment, and steady renewal supporting a heartfelt Yes.',
      },
      reversed: {
        answer: 'Maybe / Wait',
        reason: 'Reversed, The Star invites restoring hope and emotional energy before stepping into a firm decision.',
      },
    },
    relatedCardSlugs: ['the-sun', 'temperance', 'the-tower'],
    faqs: [
      {
        question: 'Why does The Star follow The Tower?',
        answer:
          'After The Tower clears away fragile illusions, The Star brings calm healing, clarity, and renewed trust in the path ahead.',
      },
      {
        question: 'What does The Star represent in love?',
        answer:
          'It symbolizes emotional openness, mutual healing, sincerity, and grounded optimism.',
      },
      {
        question: 'What does The Star reversed suggest?',
        answer:
          'It gently notes fatigue or self-doubt and encourages reconnecting with restorative habits and authentic purpose.',
      },
    ],
  },
  {
    id: 'major-18-the-moon',
    slug: 'the-moon',
    name: 'The Moon',
    number: 18,
    romanNumeral: 'XVIII',
    arcana: 'Major Arcana',
    suit: null,
    element: 'Water',
    astrologyAssociation: 'Pisces · Subconscious Depth & Navigating Fog',
    artworkMotif: 'moon-twilight-path',
    shortDescription:
      'Walking thoughtfully through ambiguity, honoring subtle intuition while distinguishing facts from anxious imagination.',
    symbolism:
      'A luminous full moon illuminates a winding road between twin watchtowers beside still water—symbolizing dreamlike depth, unspoken emotions, and the courage to move carefully when visibility is low.',
    uprightMeaning:
      'The Moon highlights uncertainty, vivid feelings, or details that are not yet fully illuminated. Avoid jumping to worst-case stories or rushing irreversible choices; verify facts gently while listening to quiet intuition.',
    reversedMeaning:
      'Reversed, The Moon signals the lifting of fog—hidden assumptions coming into clearer view, anxiety easing, and growing readiness to face facts calmly.',
    loveMeaning: {
      upright:
        'Deep emotional sensitivity paired with possible misunderstandings. Ask open, gentle questions instead of guessing what someone feels.',
      reversed:
        'Clearing up unspoken confusion and bringing honest warmth to sensitive topics that were previously left ambiguous.',
    },
    careerMeaning: {
      upright:
        'Strong imaginative insight for creative fields, alongside a reminder to verify timelines, expectations, and written details carefully.',
      reversed:
        'Workplace ambiguity resolving so you can evaluate your options with clearer, grounded facts.',
    },
    financeMeaning: {
      upright:
        'Hold off on complex or opaque financial deals until every assumption is transparent and independently verified.',
      reversed:
        'Overlooked details come to light, allowing you to organize budgets or contracts with greater confidence.',
    },
    personalGrowth: {
      upright:
        'Pay attention to dreams, recurring emotions, and fears without letting imagination write certainty.',
      reversed:
        'Welcome growing clarity and release old anxieties that no longer match present reality.',
    },
    reflectionQuestion:
      'Which parts of this situation are verified facts, and which parts are stories shaped by uncertainty or worry?',
    keywords: {
      upright: ['Ambiguity', 'Intuition', 'Subconscious', 'Sensitivity', 'Careful Discernment'],
      reversed: ['Clearing Fog', 'Revealed Truth', 'Easing Anxiety', 'Emerging Clarity', 'Grounded Insight'],
    },
    yesNo: {
      upright: {
        answer: 'Unclear – Reflect Further',
        reason: 'The Moon upright signifies incomplete visibility and strong emotional projection—gather clear facts before deciding.',
      },
      reversed: {
        answer: 'Maybe / Wait',
        reason: 'Reversed, fog is beginning to clear, but waiting briefly until full truth settles remains wisest.',
      },
    },
    relatedCardSlugs: ['the-high-priestess', 'seven-of-cups', 'the-sun'],
    faqs: [
      {
        question: 'Does The Moon always mean deception?',
        answer:
          'Not necessarily. Often it reflects honest uncertainty, heightened sensitivity, or simply not having all the facts yet.',
      },
      {
        question: 'Why does The Moon return Unclear – Reflect Further?',
        answer:
          'Because moonlight shows silhouettes rather than full daylight—this card explicitly reminds you to look closer before committing.',
      },
      {
        question: 'What changes when The Moon appears reversed?',
        answer:
          'Confusion begins to lift, unspoken details surface, and grounded clarity gradually replaces anxious guesswork.',
      },
    ],
  },
  {
    id: 'major-19-the-sun',
    slug: 'the-sun',
    name: 'The Sun',
    number: 19,
    romanNumeral: 'XIX',
    arcana: 'Major Arcana',
    suit: null,
    element: 'Fire',
    astrologyAssociation: 'Sun · Vitality, Clarity & Wholehearted Joy',
    artworkMotif: 'sun-radiant-flowers',
    shortDescription:
      'Daylight clarity, genuine joy, transparent warmth, and stepping confidently into visible vitality.',
    symbolism:
      'A radiant golden sun shines warmly over blooming sunflowers and an open garden—symbolizing honesty, thriving energy, generosity of spirit, and uncomplicated gladness.',
    uprightMeaning:
      'The Sun brings unmistakable warmth, clarity, and well-earned optimism. Shadows recede into clear daylight; share your enthusiasm openly, celebrate honest progress, and trust the sincerity of this bright season.',
    reversedMeaning:
      'Reversed, The Sun does not turn dark—it suggests temporary clouds, delaying celebration out of perfectionism, or dimming your warmth to avoid standing out. Let simple joy back in.',
    loveMeaning: {
      upright:
        'Warmth, laughter, openness, and affectionate clarity. Expressing appreciation freely nurtures deep emotional ease and mutual delight.',
      reversed:
        'Small misunderstandings or taking one another’s warmth for granted during busy weeks. Reintroduce playful quality time and open gratitude.',
    },
    careerMeaning: {
      upright:
        'Visible accomplishment, supportive teamwork, clear communication, and projects shining brightly through honest craftsmanship.',
      reversed:
        'Short-term delays in recognition or second-guessing a strong result. Keep your work transparent and trust steady quality.',
    },
    financeMeaning: {
      upright:
        'Healthy clarity, positive momentum, and enjoying the fruits of disciplined effort with generous perspective.',
      reversed:
        'Minor setbacks or overly optimistic assumptions—double-check practical numbers while staying confident.',
    },
    personalGrowth: {
      upright:
        'Let yourself experience gladness without waiting for every minor detail of life to be flawless.',
      reversed:
        'Notice where self-criticism dims your natural light, and reconnect with what brings authentic vitality.',
    },
    reflectionQuestion:
      'What bright truth or source of genuine joy deserves to be welcomed openly right now?',
    keywords: {
      upright: ['Joy', 'Clarity', 'Vitality', 'Warmth', 'Success'],
      reversed: ['Temporary Clouds', 'Muted Joy', 'Over-Optimism', 'Delayed Recognition', 'Self-Consciousness'],
    },
    yesNo: {
      upright: {
        answer: 'Yes',
        reason: 'The Sun upright is one of Tarot’s clearest affirmations of warmth, clarity, and positive momentum.',
      },
      reversed: {
        answer: 'Yes',
        reason: 'Even reversed, The Sun leans Yes—success is present, though minor delays or realistic pacing may apply.',
      },
    },
    relatedCardSlugs: ['the-star', 'the-world', 'ten-of-cups'],
    faqs: [
      {
        question: 'Why does The Sun stay positive even when reversed?',
        answer:
          'The Sun’s core vitality remains intact; reversed, it usually points only to brief delays, muted confidence, or forgetting to appreciate progress.',
      },
      {
        question: 'What does The Sun mean in a career reading?',
        answer:
          'It highlights clarity, strong visibility, creative energy, and rewarding collaboration.',
      },
      {
        question: 'What does The Sun symbolize in love?',
        answer:
          'Transparent affection, shared joy, warmth, and feeling genuinely comfortable together.',
      },
    ],
  },
  {
    id: 'major-20-judgement',
    slug: 'judgement',
    name: 'Judgement',
    number: 20,
    romanNumeral: 'XX',
    arcana: 'Major Arcana',
    suit: null,
    element: 'Fire',
    astrologyAssociation: 'Pluto · Awakening, Calling & Self-Forgiveness',
    artworkMotif: 'judgement-awakening',
    shortDescription:
      'A clarifying inner calling, releasing old self-judgment, and stepping thoughtfully into a higher chapter.',
    symbolism:
      'A clear golden horn sounds across open horizons as figures rise with outstretched arms—representing awakening conscience, renewal through forgiveness, and answering an authentic personal calling.',
    uprightMeaning:
      'Judgement signifies a moment of honest awakening where past lessons crystallize into clear purpose. Forgive earlier missteps, integrate what they taught you, and step decisively into a more aligned way of living.',
    reversedMeaning:
      'Reversed, Judgement points to harsh inner criticism, replaying past regrets, or hesitating to answer a meaningful inner call out of self-doubt.',
    loveMeaning: {
      upright:
        'A refreshing renewal of clarity—healing past grievances through sincere forgiveness or recognizing clearly what kind of partnership truly honors you.',
      reversed:
        'Holding onto old grudges or doubting your readiness for deeper connection. Release harsh judgment toward yourself and the past.',
    },
    careerMeaning: {
      upright:
        'Answering a deeper vocational calling, meaningful advancement, or a decisive review that rewards steady integrity.',
      reversed:
        'Second-guessing your track record or hesitating to apply for a role you have genuinely outgrown into.',
    },
    financeMeaning: {
      upright:
        'Wise lessons from past financial choices inform a cleaner, more purposeful strategy moving forward.',
      reversed:
        'Lingering regret over past money mistakes blocking calm, constructive action today.',
    },
    personalGrowth: {
      upright:
        'Trade self-criticism for wise discernment—growth blooms when past chapters become teachers rather than verdicts.',
      reversed:
        'Offer yourself the same fair grace you willingly extend to people you care about.',
    },
    reflectionQuestion:
      'What meaningful calling or clearer way of living is asking me to release old self-doubt and answer honestly?',
    keywords: {
      upright: ['Awakening', 'Renewal', 'Calling', 'Discernment', 'Forgiveness'],
      reversed: ['Self-Criticism', 'Doubt', 'Hesitation', 'Unresolved Regret', 'Ignoring a Call'],
    },
    yesNo: {
      upright: {
        answer: 'Yes',
        reason: 'Judgement upright affirms clear awakening, honest integration of lessons, and stepping boldly forward.',
      },
      reversed: {
        answer: 'Unclear – Reflect Further',
        reason: 'Reversed, self-doubt or unfinished reflection clouds clarity—resolve inner hesitation first.',
      },
    },
    relatedCardSlugs: ['death', 'the-world', 'justice'],
    faqs: [
      {
        question: 'Does Judgement mean others are judging me?',
        answer:
          'In Tarot, Judgement is primarily about inner awakening, honest self-evaluation, and answering a clearer personal calling.',
      },
      {
        question: 'How does Judgement differ from Justice?',
        answer:
          'Justice focuses on objective fairness and cause-and-effect, while Judgement centers on spiritual renewal, forgiveness, and stepping into a new chapter.',
      },
      {
        question: 'What does Judgement reversed highlight?',
        answer:
          'It points to harsh inner criticism or ignoring an intuitive nudge to evolve.',
      },
    ],
  },
  {
    id: 'major-21-the-world',
    slug: 'the-world',
    name: 'The World',
    number: 21,
    romanNumeral: 'XXI',
    arcana: 'Major Arcana',
    suit: null,
    element: 'Earth',
    astrologyAssociation: 'Saturn · Completion, Wholeness & Integration',
    artworkMotif: 'world-laurel-wreath',
    shortDescription:
      'Fulfilling completion of a major cycle, deep integration of hard-won wisdom, and readiness for wider horizons.',
    symbolism:
      'A serene dancing figure framed within an evergreen laurel wreath flanked by the four elemental guardians—symbolizing wholeness, mastery, gratitude, and harmonious culmination.',
    uprightMeaning:
      'The World celebrates the fulfilling completion of an important journey. Take time to honor how far you have come, integrate the wisdom earned across every stage, and welcome the wider horizon opening naturally ahead.',
    reversedMeaning:
      'Reversed, The World indicates a cycle that is nearly complete—one final loose end, conversation, or boundary still asks for attention before you can fully celebrate closure.',
    loveMeaning: {
      upright:
        'Deep fulfillment, shared milestones, cultural breadth, and feeling whole both within yourself and within partnership.',
      reversed:
        'Leaving an old emotional chapter half-closed or rushing past a small unresolved detail. Tie up loose ends kindly.',
    },
    careerMeaning: {
      upright:
        'Successful completion of a major milestone, graduation, global collaboration, or arriving at genuine mastery in your craft.',
      reversed:
        'Being ninety percent across the finish line—finish the remaining details thoroughly rather than abandoning momentum early.',
    },
    financeMeaning: {
      upright:
        'Reaching a meaningful financial milestone through steady endurance, creating room for thoughtful expansion.',
      reversed:
        'Minor administrative or planning tasks still awaiting completion before a goal feels fully settled.',
    },
    personalGrowth: {
      upright:
        'Celebrate wholeness—every challenge along the wheel contributed to the calm perspective you now carry.',
      reversed:
        'Give unfinished efforts respectful closure so you enter your next cycle unburdened.',
    },
    reflectionQuestion:
      'What meaningful cycle am I completing right now, and how can I honor the wisdom it gave me?',
    keywords: {
      upright: ['Completion', 'Wholeness', 'Integration', 'Achievement', 'Open Horizons'],
      reversed: ['Unfinished Ends', 'Almost Complete', 'Delayed Closure', 'Seeking Wholeness', 'Final Step'],
    },
    yesNo: {
      upright: {
        answer: 'Yes',
        reason: 'The World upright signifies fulfilling completion, integration, and harmonious realization.',
      },
      reversed: {
        answer: 'Maybe / Wait',
        reason: 'Reversed, The World shows you are close—wrap up remaining loose ends before expecting full completion.',
      },
    },
    relatedCardSlugs: ['the-fool', 'wheel-of-fortune', 'the-sun'],
    faqs: [
      {
        question: 'What does The World signify at the end of a spread?',
        answer:
          'It points to a deeply satisfying sense of closure, integration, and readiness to begin a fresh chapter from a wiser foundation.',
      },
      {
        question: 'Is The World reversed a negative card?',
        answer:
          'Not at all—it usually means completion is right around the corner once one or two final loose ends are consciously finished.',
      },
      {
        question: 'How do The Fool and The World connect?',
        answer:
          'The Fool begins the Major Arcana journey in open innocence (0), and The World completes it in integrated wisdom (XXI)—ready for a new spiral.',
      },
    ],
  },
];
