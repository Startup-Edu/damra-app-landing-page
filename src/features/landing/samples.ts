import type { ServedQuestion } from "@/features/play/types"

export interface Sample {
  question: ServedQuestion
  /** In the shape `buildAnswer` returns; for FILL_BLANK, every accepted value. */
  answer: unknown
  explanationEn: string
  explanationKh: string
}

type Content = Pick<ServedQuestion, "questionType" | "questionTextEn" | "questionTextKh" | "content">

const TOTAL = 6
const served = (index: number, q: Content): ServedQuestion => ({
  questionId: `sample-${index}`,
  scenarioEn: null,
  scenarioKh: null,
  imageUrl: null,
  timeLimitSeconds: null,
  index,
  total: TOTAL,
  ...q,
})

/** One question per type, answered in the browser only: nothing is sent or saved. */
export const SAMPLES: Sample[] = [
  {
    question: served(0, {
      questionType: "MCQ",
      questionTextEn: "What is the chemical formula of water?",
      questionTextKh: "តើរូបមន្តគីមីនៃទឹកគឺអ្វី?",
      content: { options: [{ id: "a", text: "CO₂" }, { id: "b", text: "H₂O" }, { id: "c", text: "O₂" }, { id: "d", text: "NaCl" }] },
    }),
    answer: { selectedOptionId: "b" },
    explanationEn: "A water molecule has two hydrogen atoms and one oxygen atom.",
    explanationKh: "ម៉ូលេគុលទឹកមានអាតូមអ៊ីដ្រូសែនពីរ និងអាតូមអុកស៊ីសែនមួយ។",
  },
  {
    question: served(1, {
      questionType: "ORDER",
      questionTextEn: "Put these lengths in order, shortest first.",
      questionTextKh: "រៀបប្រវែងទាំងនេះតាមលំដាប់ពីខ្លីទៅវែង។",
      content: {
        items: [
          { id: "km", textEn: "1 kilometre", textKh: "១ គីឡូម៉ែត្រ" },
          { id: "cm", textEn: "1 centimetre", textKh: "១ សង់ទីម៉ែត្រ" },
          { id: "m", textEn: "1 metre", textKh: "១ ម៉ែត្រ" },
        ],
      },
    }),
    answer: { orderedIds: ["cm", "m", "km"] },
    explanationEn: "100 centimetres make a metre, and 1,000 metres make a kilometre.",
    explanationKh: "១០០ សង់ទីម៉ែត្រ ស្មើ ១ ម៉ែត្រ ហើយ ១០០០ ម៉ែត្រ ស្មើ ១ គីឡូម៉ែត្រ។",
  },
  {
    question: served(2, {
      questionType: "TRUE_FALSE",
      questionTextEn: "Light travels faster than sound.",
      questionTextKh: "ពន្លឺធ្វើដំណើរលឿនជាងសំឡេង។",
      content: {},
    }),
    answer: { answer: true },
    explanationEn: "That's why you see lightning before you hear the thunder.",
    explanationKh: "ហេតុនេះហើយ អ្នកឃើញផ្លេកបន្ទោរមុនពេលឮសូរផ្គរលាន់។",
  },
  {
    question: served(3, {
      questionType: "MATCHING",
      questionTextEn: "Match each country with its capital city.",
      questionTextKh: "ផ្គូផ្គងប្រទេសនីមួយៗជាមួយរាជធានីរបស់វា។",
      content: {
        leftItems: [
          { id: "kh", textEn: "Cambodia", textKh: "កម្ពុជា" },
          { id: "jp", textEn: "Japan", textKh: "ជប៉ុន" },
          { id: "th", textEn: "Thailand", textKh: "ថៃ" },
        ],
        rightItems: [
          { id: "tokyo", textEn: "Tokyo", textKh: "តូក្យូ" },
          { id: "bangkok", textEn: "Bangkok", textKh: "បាងកក" },
          { id: "phnom-penh", textEn: "Phnom Penh", textKh: "ភ្នំពេញ" },
        ],
      },
    }),
    answer: { pairs: [{ leftId: "kh", rightId: "phnom-penh" }, { leftId: "jp", rightId: "tokyo" }, { leftId: "th", rightId: "bangkok" }] },
    explanationEn: "Cambodia: Phnom Penh. Japan: Tokyo. Thailand: Bangkok.",
    explanationKh: "កម្ពុជា៖ ភ្នំពេញ។ ជប៉ុន៖ តូក្យូ។ ថៃ៖ បាងកក។",
  },
  {
    question: served(4, {
      questionType: "FILL_BLANK",
      questionTextEn: "If 2x + 4 = 10, then x = ___",
      questionTextKh: "បើ 2x + 4 = 10 នោះ x = ___",
      content: { blanksCount: 1 },
    }),
    answer: ["3", "៣"],
    explanationEn: "2x = 10 − 4 = 6, so x = 3.",
    explanationKh: "2x = 10 − 4 = 6 ដូច្នេះ x = 3។",
  },
  {
    question: served(5, {
      questionType: "MULTI_SELECT",
      questionTextEn: "Which of these numbers are prime?",
      questionTextKh: "តើលេខណាខ្លះជាចំនួនបឋម?",
      content: { options: [{ id: "2", text: "2" }, { id: "4", text: "4" }, { id: "7", text: "7" }, { id: "9", text: "9" }] },
    }),
    answer: { selectedOptionIds: ["2", "7"] },
    explanationEn: "2 and 7 divide only by 1 and themselves. 4 = 2 × 2 and 9 = 3 × 3.",
    explanationKh: "2 និង 7 ចែកដាច់តែនឹង 1 និងខ្លួនវា។ 4 = 2 × 2 ហើយ 9 = 3 × 3។",
  },
]

/** Checks a sample answer. Real quizzes are graded by the API, never in the browser. */
export function isSampleCorrect({ question, answer }: Sample, given: unknown): boolean {
  if (question.questionType === "FILL_BLANK") {
    const [blank] = (given as { blanks: { value: string }[] }).blanks
    return (answer as string[]).includes(blank.value.trim())
  }
  if (question.questionType === "MULTI_SELECT") {
    const ids = (a: unknown) => [...(a as { selectedOptionIds: string[] }).selectedOptionIds].sort().join()
    return ids(given) === ids(answer)
  }
  return JSON.stringify(given) === JSON.stringify(answer)
}
