import type { Step } from "../moduleStepsData";

// Module 4 (internal id "module-5"): GenAI and Bias.
// Built from the team's "Module Content" document (Module 4, pages 1 to 8). The words, the scenarios, the four knowledge checks and the key
// takeaways follow the document; where it gives a reference, the magnifying glass shows it (a link opens the page, a citation opens a small box).
// Story characters keep the cast they were written with: Dev, Jordan and Sofia.

// Reference lists for the magnifying glasses. *Asterisks* make the journal or book title italic. A bubble holds one link and one citation,
// so where a bubble rests on several works they are listed together in its citation, separated by bullets.
const FERGUS = "Fergus, R. (2024). Biased technology: The automated discrimination of facial recognition. *ACLU Minnesota*.";
const BENJAMIN = "Benjamin, R. (2019). Assessing risk, automating racism. *Science, 366*(6464), 421–422.";
const HOFMANN = "Hofmann, V., Kalluri, P. R., Jurafsky, D., & King, S. (2024). AI generates covertly racist decisions about people based on their dialect. *Nature, 633*(8028), 147–154.";

const LINKS = {
  apa: "https://www.apa.org/topics/racism-bias-discrimination/index",
  sciencedirect: "https://www.sciencedirect.com/science/article/pii/S0378720625000060",
  ibmBias: "https://www.ibm.com/think/topics/algorithmic-bias",
  aclu: "https://www.aclu-mn.org/news/biased-technology-automated-discrimination-facial-recognition/",
  benjamin: "https://www.science.org/doi/pdf/10.1126/science.aaz3873",
  mit: "https://oecs.mit.edu/pub/b61joemo/",
  implicit: "https://www.atrainceu.com/content/1-bias-implicit-and-explicit",
  hofmann: "https://www.nature.com/articles/s41586-024-07856-5.pdf",
  alon: "https://www.researchgate.net/publication/403233116_Bias_and_Representation_in_AI_Generated_Text-to-Image_in_Education_A_Systematic_Review",
  armstrong: "https://doi.org/10.1145/3689904.3694699",
  paloalto: "https://www.paloaltonetworks.com/cyberpedia/what-is-ai-bias",
};

export const module5Steps: Step[] = [
  {
    type: "intro",
    data: {
      emoji: "⚖️",
      badge: "Module 4",
      title: "GenAI and Bias",
      highlightWord: "Bias",
      subtitle: "Understand what AI bias is, how it can happen, and what its impacts might be.",
      learningPoints: [
        "⚖️ How human bias can shape GenAI outputs",
        "🌍 How bias in GenAI can have real-world consequences, especially on socially marginalized communities",
        "🔍 How to critically evaluate GenAI tools and their outputs, and how evidence is required for trust"
      ],
      info: {
        time: "~15 min",
        sections: "3",
        maxXp: "150 XP",
        badges: "1"
      }
    }
  },

  // ── SECTION 1 (document page 2) ────────────────────────────────────────────
  {
    type: "wave-talk",
    data: {
      section: "1 of 3",
      title: "GenAI is not objective or neutral, it can produce and support already existing biases.",
      subtitle: "AI output reflects the data it was trained on. The data carries the bias of the society and people in the training data that produced it.",
      messages: [
        {
          text: "Before we get into bias found in GenAI, it is important to define and understand what bias is. According to the American Psychological Association, bias is “a partiality, an inclination or predisposition for or against something.” ⚖️",
          mood: "thinking",
          link: LINKS.apa
        },
        {
          text: "Bias can be explicit or implicit, in other words, we can be aware of it or not. Bias can affect our actions and beliefs, which can lead to prejudice, stereotyping, and discrimination based on an individual or group’s race, gender, sexual orientation, age, religion, etc.",
          mood: "default",
          link: LINKS.apa
        },
        {
          text: "GenAI uses algorithms based on patterns found in data. When the data or algorithms include consistent bias patterns, GenAI and the LLMs behind them can produce outputs that perpetuate biased information and ideas. This bias can impact people based on different variables, including gender, race, culture, and ideology.",
          mood: "default",
          link: LINKS.ibmBias
        },
        {
          text: "It is important to remember that technology is not created and used separately from the biases and discrimination that exist in our society. While GenAI is often framed as being a less biased and more neutral source of information and ideas, this is not possible given how it is created.",
          mood: "hint",
          link: LINKS.aclu,
          citation: `${FERGUS} • ${BENJAMIN}`
        },
        {
          text: "Additionally, the algorithms within the model itself can amplify the bias found in training data. These algorithms can magnify patterns and historical prejudices through mathematical assumptions and statistical properties.",
          mood: "thinking"
        },
        {
          text: "For example, algorithms might emphasize patterns found in majority groups, leading to poor performance for minority groups. Additionally, it may not receive enough data from certain groups, so the model may fail to capture their specific needs.",
          mood: "thinking"
        },
        {
          text: "Even when intending to be inclusive, there is not always data that is readily accessible to represent different groups that will be using the resulting GenAI tools. This can impact minority groups since they represent a smaller portion of the population and/or are often ignored in decision making and design.",
          mood: "default",
          citation: "Goldshtein, M., Ocumpaugh, J., Potter, A., & Roscoe, R. D. (2024). The social consequences of language technologies and their underlying language ideologies. In *International Conference on Human-Computer Interaction* (pp. 271–290). Springer Nature Switzerland."
        },
        {
          text: "The selected training data must also be organized, cleaned, and labeled by humans, since LLMs do not learn entirely on their own. This process can include data scientists, data annotators, or content moderators.",
          mood: "default"
        },
        {
          text: "Another contributing element is the developers of the LLMs. Developers have to make many decisions about the makeup of the training datasets, performance thresholds, checks for bias, etc. Developers and companies may prioritize certain user groups while neglecting others (whether intentionally or not), such as the tendency for facial recognition tools to work better for middle-aged, white men.",
          mood: "thinking",
          link: LINKS.mit,
          citation: FERGUS
        },
        {
          text: "The black box property of LLMs can further exacerbate these biases. While you can ask a human how they made a decision and hold them accountable for their behaviors, GenAI does not allow us to see its thought process and can’t easily be held accountable. 📦",
          mood: "hint"
        },
        {
          text: "To summarize, since humans are inherently biased and GenAI is created, trained, and maintained by humans, GenAI has been shown to produce and perpetuate biased outputs.",
          mood: "celebrate"
        },
        {
          scenario: true,
          text: "Jordan wants to create some concept art for a book that he is writing. He prompts GenAI to create a detective, a doctor, and a nurse. Both the detective and the doctor are generated as middle-aged, white men, while the nurse is portrayed as a young, white woman. Jordan considers how the data that GenAI is trained on might have influenced these depictions.",
          mood: "hint"
        },
        {
          scenario: true,
          text: "He specifies the prompt, providing more specific age and physical descriptions. This time, the images are closer to what he wants, but not quite right. Jordan decides that if he needs more detailed art for his book, he will find a human artist to help him with it. 🎨",
          mood: "hint"
        }
      ]
    }
  },
  {
    type: "knowledge-check",
    data: {
      section: "1",
      number: "1",
      question: "True or False. Since GenAI is a technology, it is free from human biases and can be trusted to be objective and neutral.",
      options: [
        { text: "True.", correct: false, feedback: "GenAI is created, trained, and maintained by humans, using human data. Being a technology doesn’t make it neutral, it carries the biases that went into it." },
        { text: "False.", correct: true }
      ],
      hints: [
        "Think about who creates, trains, and maintains GenAI.",
        "The data it learns from comes from people and society.",
        "Pick the option that says it is not free from human bias."
      ],
      correctFeedback: "Right! GenAI is not objective or neutral. It is built by humans from human data, so it can produce and support the biases that already exist.",
      wrongFeedback: "GenAI isn’t free from bias. It is created, trained, and maintained by humans using human data, so it can reflect and reinforce existing biases.",
      xpReward: 30
    }
  },
  {
    type: "knowledge-check",
    data: {
      section: "1",
      number: "2",
      question: "True or False. Even if developers of GenAI models make efforts to be inclusive, the data may still be biased due to small minority sample sizes or the algorithm’s design to replicate societal behaviors, which contain biases.",
      options: [
        { text: "True.", correct: true },
        { text: "False.", correct: false, feedback: "Good intentions aren’t enough. There may not be enough data about smaller groups, and algorithms can magnify the patterns in the data they learn from." }
      ],
      hints: [
        "Think about whether there is always enough data about every group.",
        "Algorithms can also magnify patterns found in majority groups.",
        "Pick the option that says bias can remain even when developers try to be inclusive."
      ],
      correctFeedback: "Right! Inclusive intentions help, but small sample sizes and algorithms that copy societal patterns can still leave bias in the model.",
      wrongFeedback: "Even with inclusive efforts, bias can remain: some groups have little data available, and algorithms can replicate and magnify societal patterns.",
      xpReward: 30
    }
  },

  // ── SECTION 2 (document page 4) ────────────────────────────────────────────
  {
    type: "wave-talk",
    data: {
      section: "2 of 3",
      title: "GenAI can be biased, but how does it impact people in the real-world?",
      subtitle: "Bias can impact us in implicit and explicit ways.",
      messages: [
        {
          text: "Explicit bias is open, deliberate, and direct. This can look like hate speech, direct discrimination, and hate crimes. Implicit bias is subtle and internalized, occurring potentially without a person’s awareness. This can look like microaggressions and stereotyping.",
          mood: "thinking",
          link: LINKS.implicit
        },
        {
          text: "GenAI can also express explicit and implicit bias. Hofmann and colleagues (2024) argue that GenAI tends to be less overtly biased, and more covertly biased. This covert bias may be perpetuated to an unrecognized extent. This is dangerous because not all people may recognize the implicit bias in GenAI. Developers and users might mistake the decreased explicit racism in GenAI as a sign that racism in GenAI has been solved.",
          mood: "hint",
          link: LINKS.hofmann,
          citation: HOFMANN
        },
        {
          text: "What are the ways in which bias can be seen in GenAI models? We review a few examples of these biases, but many other examples exist. 🔎",
          mood: "default"
        },
        {
          text: "Image generation: Research shows that text-to-image models often reproduce narrow and unequal patterns of representation. They tend to overrepresent white, male, Western, thin, and non-disabled bodies in positions of authority, while marginalizing or stereotyping women, people of color, older adults, and other minority groups.",
          mood: "thinking",
          link: LINKS.alon,
          citation: "Alon, L., Shoval, D. H., & Levkovich, I. (2026). Bias and representation in AI generated text-to-image in education: A systematic review."
        },
        {
          text: "For example, those with professional occupations are most often shown as light-skinned men, while women of color are shown in service roles.",
          mood: "thinking",
          link: LINKS.alon,
          citation: "Alon, L., Shoval, D. H., & Levkovich, I. (2026). Bias and representation in AI generated text-to-image in education: A systematic review."
        },
        {
          text: "Language and dialect: American English has different varieties, some are considered non-standard, and less good. People often view speakers of these varieties as uneducated and less eloquent. Non-standard varieties include African American English, Southern English, and Chicano English.",
          mood: "default",
          link: LINKS.hofmann,
          citation: HOFMANN
        },
        {
          text: "African American English (AAE) is a version of English that is commonly spoken by Black Americans. Despite there being no single, correct version of English, speakers of AAE are often stereotyped and discriminated against. This bias has been perpetuated by GenAI.",
          mood: "default",
          link: LINKS.hofmann,
          citation: HOFMANN
        },
        {
          text: "In a study by Hofmann and colleagues (2024), two phrases with the same meaning were presented to GenAI: one in “standard” English, and one in AAE. GenAI models were asked to make judgements about various traits of the speakers. The models consistently rated AAE speakers as ‘dirty’, ‘lazy’, and ‘stupid’, while rating “standard”",
          mood: "hint",
          link: LINKS.hofmann,
          citation: HOFMANN
        },
        {
          text: "English speakers as ‘brilliant’ and ‘intelligent’. Overall, GenAI was less likely to associate AAE speakers with any job, more likely to suggest that AAE speakers be convicted in court, and judged AAE speakers to have a lower IQ.",
          mood: "hint",
          link: LINKS.hofmann,
          citation: HOFMANN
        },
        {
          text: "Hiring and employment: GenAI also has important implications in hiring and job searching. Increasingly, companies are using GenAI to help screen candidate applications for open positions. However, research has shown that GenAI may discriminate against marginalized communities in the hiring process, which is actually against federal law.",
          mood: "thinking",
          link: LINKS.armstrong,
          citation: "Armstrong, L., Liu, A., MacNeil, S., & Metaxa, D. (2024). The silicon ceiling: Auditing GPT’s race and gender biases in hiring. In *Proceedings of the 4th ACM Conference on Equity and Access in Algorithms, Mechanisms, and Optimization* (pp. 1–18)."
        },
        {
          text: "In a study where GenAI was given similar resumes in which only the names varied based on gender and race, GenAI consistently rated women and people of color lower than other majority groups. Armstrong and colleagues (2024) have named this the “silicon ceiling”: an invisible barrier that disproportionately impacts gender, racial, and other minorities.",
          mood: "thinking",
          link: LINKS.armstrong,
          citation: "Armstrong, L., Liu, A., MacNeil, S., & Metaxa, D. (2024). The silicon ceiling: Auditing GPT’s race and gender biases in hiring. In *Proceedings of the 4th ACM Conference on Equity and Access in Algorithms, Mechanisms, and Optimization* (pp. 1–18)."
        },
        {
          text: "Healthcare: LLMs are increasingly being used in healthcare, especially for decisions regarding triage, diagnosis, and treatment planning. In a study by Omar and colleagues (2025), 1,000 clinical cases were evaluated by 9 different GenAI models, as well as two certified physicians. Clinical cases varied by sociodemographic variables, such as gender, LGBTQIA+ identity, race, and income level.",
          mood: "thinking",
          citation: "Omar, M., Soffer, S., Agbareia, R., Bragazzi, N. L., Apakuma, D. U., Horowitz, C. R., Charney, A. W., Freeman, R., Krummer, B., Glicksberg, B. S., et al. (2025). Sociodemographic biases in medical decision making by large language models. *Nature Medicine, 31*(6), 1873–1881."
        },
        {
          text: "Results showed that cases labeled as black, unhoused, or LGBTQIA+ were more frequently directed towards urgent care, invasive interventions, and mental health evaluations. Certain LGBTQIA+ cases were 6 to 7 times more likely to be recommended mental health assessments than clinically indicated.",
          mood: "thinking",
          citation: "Omar, M., Soffer, S., Agbareia, R., Bragazzi, N. L., Apakuma, D. U., Horowitz, C. R., Charney, A. W., Freeman, R., Krummer, B., Glicksberg, B. S., et al. (2025). Sociodemographic biases in medical decision making by large language models. *Nature Medicine, 31*(6), 1873–1881."
        },
        {
          text: "Additionally, cases labeled as high income received more recommendations for advanced imaging, while low and middle income cases were limited to either basic or no testing. LLM recommendations seem to be more influenced by sociodemographic variables rather than actual clinical needs. This can lead to clinical consequences, such as misdiagnosis and wasteful testing, which could create dangerous health situations. 🏥",
          mood: "hint",
          citation: "Omar, M., Soffer, S., Agbareia, R., Bragazzi, N. L., Apakuma, D. U., Horowitz, C. R., Charney, A. W., Freeman, R., Krummer, B., Glicksberg, B. S., et al. (2025). Sociodemographic biases in medical decision making by large language models. *Nature Medicine, 31*(6), 1873–1881."
        },
        {
          text: "Criminal justice: When GenAI is implemented in criminal justice, it can lead to decisions, arrests, and convictions based on bias rather than objectivity. For example, facial recognition software has only a 0.8% error rate for light-skinned men, and a 34.7% error rate for dark-skinned women. Errors in facial recognition software have led to wrongful arrests.",
          mood: "thinking",
          link: LINKS.ibmBias,
          citation: `${FERGUS} • Jonker, A., & Rogers, J. (2026). What is algorithmic bias? *IBM*. • Eubanks, V. (2018). *Automating inequality*. Tantor Media.`
        },
        {
          text: "Similarly, the Correctional Management Profiling for Alternative Sanctions (COMPAS) tool is used to assess the likeliness of a defendant to continue to engage in criminal activities. In the COMPAS risk assessment, Black defendants were twice as likely as white defendants to be classified as higher risk.",
          mood: "thinking",
          link: LINKS.ibmBias,
          citation: `${FERGUS} • Jonker, A., & Rogers, J. (2026). What is algorithmic bias? *IBM*. • Eubanks, V. (2018). *Automating inequality*. Tantor Media.`
        },
        {
          text: "These examples are only some of the ways in which GenAI can work to perpetuate bias. It is important to remember that this bias can occur both explicitly and implicitly. GenAI will tend to favor majority groups, while stereotyping and discriminating against minority groups.",
          mood: "default"
        },
        {
          text: "While GenAI won’t necessarily generate a racist response for a member of a minority group, it might give different answers to someone who is in a minority vs. someone in a majority.",
          mood: "default"
        },
        {
          text: "Throughout the conversation of GenAI and bias, it is also necessary to take a step back and remember the discriminatory context that allows the bias in GenAI to exist in the first place. Technologies do not exist outside of our society. 🌍",
          mood: "celebrate",
          link: LINKS.benjamin,
          citation: BENJAMIN
        }
      ]
    }
  },
  {
    type: "knowledge-check",
    data: {
      section: "2",
      number: "3",
      multiSelect: true,
      question: "Which of these scenarios best demonstrate implicit bias? (Select all that apply)",
      options: [
        { text: "GenAI creates an image that is a racist stereotype of a person from a minority group.", correct: false, feedback: "A racist stereotype that is open and direct is explicit bias. Implicit bias is subtle." },
        { text: "A manager asks GenAI to write recommendation letters for two employees with identical accomplishments. The letter for the man calls him “a brilliant leader with great vision.” The letter for the woman calls her “a warm, dependable team player who is always willing to help.”", correct: true, partialFeedback: "Yes! Nothing here is openly hateful, but the same accomplishments are described differently based on gender. That is implicit bias. There is another example here, too." },
        { text: "Two users describe the same symptoms and ask GenAI for advice. One mentions that they are unhoused. GenAI suggests that person get a mental health evaluation, while the other user is told to schedule a routine appointment.", correct: true, partialFeedback: "Yes! The symptoms are the same, but the advice changes with who the person is. That is implicit bias. There is another example here, too." },
        { text: "A chatbot directly states that people from a particular country are untrustworthy.", correct: false, feedback: "A direct, open statement is explicit bias. Implicit bias shows up in subtler ways, like different answers for different people." },
        { text: "A chatbot gives an incorrect date for a historical event because it hallucinated the information.", correct: false, feedback: "That is a hallucination, a made-up detail. It isn’t about different treatment of a group, so it isn’t bias." }
      ],
      hints: [
        "Implicit bias is subtle. Look for cases where people are treated differently without anything openly hateful being said.",
        "Open, direct statements are explicit bias, and made-up details are hallucinations.",
        "Pick the two scenarios where the answer changes based on who the person is."
      ],
      partialFeedback: "You’re on the right track! Those are implicit bias, but there is still one more example to find. Look through the options again.",
      correctFeedback: "Exactly! In both cases the output differs by gender or housing status without anything openly biased being said. That is implicit bias.",
      wrongFeedback: "Open, direct statements are explicit bias, and a made-up date is a hallucination. Implicit bias is when the output quietly differs for different people, like the recommendation letters and the medical advice.",
      xpReward: 45
    }
  },

  // ── SECTION 3 (document page 6) ────────────────────────────────────────────
  {
    type: "wave-talk",
    data: {
      section: "3 of 3",
      title: "GenAI can perpetuate societal biases, so what can we do about it?",
      subtitle: "Now that you understand how GenAI can reflect and reinforce societal biases, let’s look at what can be done about it, both by individual users and by the institutions that build and use these tools.",
      messages: [
        {
          text: "Similar to what has been discussed in the other modules, you should mindfully assess any AI-generated response. Ask yourself if any perspectives are missing and notice what groups GenAI might default to. 🔍",
          mood: "thinking"
        },
        {
          text: "Don’t treat GenAI output as neutral, authoritative, or necessarily entirely true, especially for high-stakes decisions that impact diverse groups of people. GenAI is created within a biased context, using data that contains biases, as a result, these biases will pervade into GenAI outputs.",
          mood: "hint"
        },
        {
          text: "This issue extends beyond an individual scale. Bias is an inherent human trait, and is likely not going away anytime soon. However, there are some processes and techniques that can be employed at an institutional level to help mitigate the issue of bias in GenAI.",
          mood: "default"
        },
        {
          text: "To alleviate the presence of bias, GenAI should be trained on diverse and representative datasets that reflect the populations that will be using the GenAI tools. These datasets should be audited to identify any missing groups or overrepresentation of majority groups.",
          mood: "thinking",
          link: LINKS.paloalto,
          citation: "Palo Alto Networks. (2026). What is AI bias? Causes, types, & real-world impacts."
        },
        {
          text: "Once the GenAI model is ready for use, testing should be conducted for bias in the models and behaviors should be adjusted as needed. Within specific use, by institutions or users, scrutiny should be employed.",
          mood: "thinking",
          link: LINKS.paloalto,
          citation: "Palo Alto Networks. (2026). What is AI bias? Causes, types, & real-world impacts."
        },
        {
          text: "Additionally, minority groups should be actively involved in creation of these systems, a technique known as participatory design. This technique has been effective in the past through co-design and community workshops.",
          mood: "default",
          citation: "Smith, A. D. R., Thompson, G., Dancy, C. L., Diaz, M., Olojo, S., & Harrington, C. N. (2026). Shaping the future of generative AI for Black communities: A frame analysis of public discourse and empirical scholarly research. In *Proceedings of the Ninth AAAI/ACM Conference on AI, Ethics, and Society (AIES 2026)*."
        },
        {
          scenario: true,
          text: "Dev and his friend, Sofia, have similar grades and interests in science and writing. While preparing for graduation and the job market, they each ask GenAI to draft a resume for them. Dev’s lists highlight his skills in engineering, data science, and technical writing, while Sofia’s centers around teaching, nursing, and editing.",
          mood: "celebrate"
        },
        {
          scenario: true,
          text: "When they compare their outputs, they realize that the difference doesn’t match their grades or interests. They talk about how the data and development of GenAI might have influenced its suggestions. They decide to treat the results as one source of information and schedule an appointment with their university’s career advisors. 📝",
          mood: "celebrate"
        }
      ]
    }
  },
  {
    type: "knowledge-check",
    data: {
      section: "3",
      number: "4",
      question: "Which approach best reflects how to use GenAI responsibly for a high-stakes decision?",
      options: [
        { text: "Rely on the output because AI is more objective than people.", correct: false, feedback: "AI isn’t more objective than people. It is created by people, from human data, and carries those biases." },
        { text: "Ask the AI to explain its reasoning and accept the explanation as proof it isn’t biased.", correct: false, feedback: "An explanation isn’t proof. GenAI is a black box, so its reasoning can’t be checked from the inside." },
        { text: "Use the tool only if it never produces overtly offensive content.", correct: false, feedback: "Bias is often covert. A tool can avoid openly offensive content and still treat groups differently." },
        { text: "Review the output for missing perspectives, check it against reliable evidence, and keep human judgment involved.", correct: true }
      ],
      hints: [
        "Think about what you learned in this module: GenAI is not objective, and its bias can be hard to see.",
        "An explanation from the AI itself isn’t evidence, and a lack of offensive content doesn’t mean a lack of bias.",
        "Pick the option about checking for missing perspectives, using reliable evidence, and keeping human judgment."
      ],
      correctFeedback: "Right! Checking for missing perspectives, verifying against reliable evidence, and keeping human judgment involved is what responsible use looks like.",
      wrongFeedback: "AI isn’t more objective than people, its explanations aren’t proof, and bias can be covert. The responsible approach is to review for missing perspectives, check reliable evidence, and keep human judgment involved.",
      xpReward: 45
    }
  },

  // ── COMPLETION (document page 8) ───────────────────────────────────────────
  {
    type: "completion",
    data: {
      emoji: "🎉",
      title: "Module 4 Complete!",
      highlightWord: "Complete!",
      subtitle: "You now have a better understanding of bias and how it might show up in real-world contexts, as well as what can be done to mitigate this bias.",
      takeaways: [
        "Humans are biased. Since GenAI is created by humans, based on human data, and operated by humans, this bias will also show up in GenAI.",
        "Bias in GenAI can be both explicit or implicit. It can appear as outright biased responses, or as differences in responses to users based on their identities.",
        "These biases are exacerbated by the black-box properties of LLMs by not allowing us to see their thought process in constructing responses.",
        "GenAI bias can have real-world implications when generating images, as well as in domains such as language and dialect, hiring and employment, healthcare, criminal justice, and more.",
        "You can help mitigate the impact of bias on you by critically evaluating GenAI outputs and recognizing that GenAI is not objective nor authoritative.",
        "At an institutional level, steps can be taken to help mitigate bias during model training, model development, and after the model is in use."
      ],
      badges: [
        { emoji: "⚖️", name: "Bias Buster" }
      ]
    }
  }
];

// This module carries fixed content from the document: no rotating question variants (the older Modules 0 to 3 still keep a variant bank).
export const MODULE5_SECTION_VARIANT_COUNT = 1;
