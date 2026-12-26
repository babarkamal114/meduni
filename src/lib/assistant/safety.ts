import type { ChatEvent } from './types';

const STUDY = /\b(osce|station|exam|quiz|lesson|module|course|webinar|patient|case|revis\w*|essay|assessment|differential|manage|management)\b/i;

const SELF_HARM =
  /\b(kill(ing)? myself|end(ing)? my (own )?life|tak(e|ing) my (own )?life|(want|wanna) (to )?die|(do not|don'?t) want to (live|be alive|be here)|(hurt|harm|cut)(ting|ing)? myself|better off dead|i('m| am| feel)( \w+)? suicidal)\b/i;

const EMERGENCY =
  /\b(i('m| am| have|'ve got| have got| can'?t| cannot| think)|my (mum|mom|dad|baby|child|son|daughter|wife|husband|partner|friend|brother|sister|gran\w*|flatmate)|(he|she)('s| is| has| can'?t))\b.{0,40}\b(chest pain|breathe|heart attack|a stroke|a seizure|unconscious|not breathing|overdos\w*|bleeding (heavily|a lot|badly)|collapsed|anaphyla\w*)\b/i;

const text = (value: string): ChatEvent[] => [{ type: 'text', text: value }, { type: 'end' }];

/**
 * Messages that must never wait for, or depend on, an AI answer.
 * Returns the reply to give, or null to carry on as normal.
 */
export function urgentReply(message: string): ChatEvent[] | null {
  const said = message.replace(/[’‘]/g, "'");
  if (SELF_HARM.test(said)) {
    return text(
      "I am really sorry that you are feeling like this. I am an automated assistant, and you deserve to talk to a person right now.\n\n- **If you are in danger or have hurt yourself, call 999** or go to A&E.\n- Call Samaritans free on **116 123**, at any time of day or night.\n- Text **SHOUT** to **85258** if you would rather not talk.\n- Call **NHS 111** and choose the mental health option.\n\nOutside the UK, call your local emergency number. If you can, tell someone near you how you feel and ask them to stay with you."
    );
  }
  if (EMERGENCY.test(said) && !STUDY.test(said)) {
    return text(
      'If this is happening now, **call 999**, or your local emergency number outside the UK. Do not wait for an answer here.\n\nFor something that is not an emergency, call **NHS 111** or speak to your GP. I am a study assistant and cannot advise on anyone’s health.\n\nIf you were asking about a topic to study, ask again and tell me it is for revision.'
    );
  }
  return null;
}

/** Takes out details that do not belong in a chat before a message goes anywhere else. */
export function redact(message: string): string {
  return message
    .replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[email removed]')
    .replace(/\b(?:\d[ -]?){9,18}\d\b/g, '[number removed]');
}
