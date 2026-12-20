"use client"

import { useState } from "react"
import { Alert, Button, Checkbox, IconButton, RadioGroup, Select, TextField } from "@/ds"
import { RichText } from "@/components/RichText"
import { itemText, localizedText } from "@/lib/display"
import { isFormatted, plainText } from "@/lib/rich-text"
import type { Locale } from "@/i18n/config"
import type { Dictionary } from "@/i18n/km"
import type { ServedQuestion } from "./types"
import { blankIds, buildAnswer, initialDraft, leftItems, moveItem, rightItems, type AnswerDraft } from "./answers"

interface QuestionCardProps {
  question: ServedQuestion
  locale: Locale
  labels: Dictionary["play"]
  disabled: boolean
  onSubmit: (answer: unknown) => void
}

/** One question. Re-mounted with `key={questionId}` so its draft resets per question. */
export function QuestionCard({ question, locale, labels, disabled, onSubmit }: QuestionCardProps) {
  const [draft, setDraft] = useState<AnswerDraft>(() => initialDraft(question))
  const [showRequired, setShowRequired] = useState(false)
  const answer = buildAnswer(question, draft)
  const scenario = localizedText(locale, question.scenarioEn, question.scenarioKh)

  const matches = rightItems(question.content).map((item) => ({ id: item.id, text: itemText(item, locale) }))

  const patch = (next: Partial<AnswerDraft>) => setDraft((current) => ({ ...current, ...next }))

  const submit = () => {
    if (!answer) {
      setShowRequired(true)
      return
    }
    setShowRequired(false)
    onSubmit(answer)
  }

  return (
    <div className="flex flex-col gap-4">
      {scenario ? (
        <div className="body-sm text-ink-muted">
          <RichText text={scenario} />
        </div>
      ) : null}
      <div className="body-lg font-medium text-ink">
        <RichText text={localizedText(locale, question.questionTextEn, question.questionTextKh)} />
      </div>
      {question.imageUrl ? (
        // eslint-disable-next-line @next/next/no-img-element -- optional question media from the API
        <img src={question.imageUrl} alt="" className="w-full rounded-md object-cover" />
      ) : null}

      {question.questionType === "MCQ" ? (
        <RadioGroup className="answer-rows"
          name={`q-${question.questionId}`}
          label={labels.choose}
          value={draft.optionId}
          onChange={(optionId) => patch({ optionId })}
          options={(question.content.options ?? []).map((option) => ({ value: option.id, label: <RichText inline text={itemText(option, locale)} /> }))}
        />
      ) : null}

      {question.questionType === "TRUE_FALSE" ? (
        <RadioGroup className="answer-rows"
          name={`q-${question.questionId}`}
          label={labels.choose}
          value={draft.bool === undefined ? undefined : String(draft.bool)}
          onChange={(value) => patch({ bool: value === "true" })}
          options={[
            { value: "true", label: labels.true },
            { value: "false", label: labels.false },
          ]}
        />
      ) : null}

      {question.questionType === "MULTI_SELECT" ? (
        <fieldset className="answer-rows">
          <legend className="ds-field__label">{labels.multiHint}</legend>
          {(question.content.options ?? []).map((option) => (
            <Checkbox
              key={option.id}
              label={<RichText inline text={itemText(option, locale)} />}
              checked={draft.optionIds.includes(option.id)}
              onChange={(event) =>
                patch({ optionIds: event.currentTarget.checked ? [...draft.optionIds, option.id] : draft.optionIds.filter((id) => id !== option.id) })
              }
            />
          ))}
        </fieldset>
      ) : null}

      {question.questionType === "FILL_BLANK" ? (
        <div className="flex flex-col gap-3">
          <p className="body-sm text-ink-muted">{labels.fillHint}</p>
          {blankIds(question.content).map((id, index) => (
            <TextField
              key={id}
              label={`${labels.blanks} ${index + 1}`}
              value={draft.blanks[id] ?? ""}
              onChange={(event) => patch({ blanks: { ...draft.blanks, [id]: event.currentTarget.value } })}
              autoComplete="off"
            />
          ))}
        </div>
      ) : null}

      {question.questionType === "ORDER" ? (
        <div className="flex flex-col gap-2">
          <p className="body-sm text-ink-muted">{labels.orderHint}</p>
          {draft.order.map((id, index) => {
            const item = question.content.items?.find((candidate) => candidate.id === id)
            return (
              <div key={id} className="flex min-h-12 items-center gap-2 rounded-md bg-surface-sunken px-3 py-2">
                <span className="caption w-5 text-ink-subtle">{index + 1}</span>
                <span className="body-sm flex-1 text-ink"><RichText inline text={item ? itemText(item, locale) : id} /></span>
                <IconButton
                  icon="chevron-up"
                  label={labels.moveUp}
                  size="sm"
                  disabled={index === 0 || disabled}
                  onClick={() => patch({ order: moveItem(draft.order, index, -1) })}
                />
                <IconButton
                  icon="chevron-down"
                  label={labels.moveDown}
                  size="sm"
                  disabled={index === draft.order.length - 1 || disabled}
                  onClick={() => patch({ order: moveItem(draft.order, index, 1) })}
                />
              </div>
            )
          })}
        </div>
      ) : null}

      {question.questionType === "MATCHING" ? (
        <div className="flex flex-col gap-5">
          <p className="body-sm text-ink-muted">{labels.matchHint}</p>
          {leftItems(question.content).map((left) => {
            const label = <RichText inline text={itemText(left, locale)} />
            const pick = (rightId: string) => patch({ pairs: { ...draft.pairs, [left.id]: rightId } })
            // A native dropdown can't draw formulas or x².
            return matches.some(({ text }) => isFormatted(text)) ? (
              <RadioGroup className="answer-rows"
                key={left.id}
                name={`q-${question.questionId}-${left.id}`}
                label={label}
                value={draft.pairs[left.id]}
                onChange={pick}
                options={matches.map(({ id, text }) => ({ value: id, label: <RichText inline text={text} /> }))}
              />
            ) : (
              <Select
                key={left.id}
                label={label}
                placeholder={labels.choose}
                value={draft.pairs[left.id] ?? ""}
                onChange={(event) => pick(event.currentTarget.value)}
                options={matches.map(({ id, text }) => ({ value: id, label: plainText(text) }))}
              />
            )
          })}
        </div>
      ) : null}

      {showRequired && !answer ? <Alert tone="warning">{labels.answerRequired}</Alert> : null}

      <Button type="button" variant="primary" size="lg" fullWidth onClick={submit} disabled={disabled}>
        {labels.submit}
      </Button>
    </div>
  )
}
