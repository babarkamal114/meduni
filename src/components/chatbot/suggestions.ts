/** Questions to start with, picked for the page someone is on. */
export function suggestionsFor(path: string, isMember: boolean, isAi: boolean): string[] {
  if (/\/lesson\//.test(path)) return isAi ? ['Explain this lesson simply', 'What are the key points?', 'Test me on this lesson'] : ['Why is my lesson locked?', 'What should I do next?', 'Do I get a certificate?'];
  if (path.startsWith('/dashboard/webinars') || path.startsWith('/dashboard/tickets')) return ['When is my next session?', 'How do I join a live session?', 'How do refunds work?'];
  if (path.startsWith('/dashboard/certificates')) return ['Do I get a certificate?', 'Does it count for CPD?', 'What should I do next?'];
  if (isMember) return ['What should I do next?', 'When is my next session?', 'What webinars are coming up?'];
  if (/^\/(webinars|pricing)/.test(path)) return ['What webinars are coming up?', 'Can I watch a replay?', 'How do refunds work?'];
  if (/^\/(courses|guides)/.test(path)) return ['Are the courses free?', 'Do I get a certificate?', 'Which courses do you have?'];
  if (/^\/(osce|exam|anatomy|how-we)/.test(path)) return isAi ? ['How do I tell central from peripheral vertigo?', 'Test me on heart anatomy', 'How do I practise for OSCEs?'] : ['How do I practise for OSCEs?', 'What do you have on vertigo?', 'What webinars are coming up?'];
  return ['How does MedUni work?', 'What webinars are coming up?', 'Are the courses free?'];
}
