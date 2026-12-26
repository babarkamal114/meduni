import Link from 'next/link';
import type { LegalSection } from '@/components/marketing/legal-page';

export interface Guide {
  slug: string;
  title: string;
  description: string;
  lead: string;
  published: string;
  updated: string;
  /** Clinical guides stay hidden from everyone but admins until a clinician has checked them. */
  isClinical: boolean;
  /**
   * Fill this in once a named clinician has read the guide and agreed to it. That is what publishes it.
   * Example: { name: 'Dr Jane Smith', role: 'Consultant in emergency medicine', date: '2027-01-10' }
   */
  reviewer: { name: string; role: string; date: string } | null;
  sections: LegalSection[];
  sources: { title: string; href: string }[];
  next: { href: string; title: string }[];
}

export const isPublished = (guide: Guide): boolean => !guide.isClinical || guide.reviewer !== null;

export const GUIDES: Guide[] = [
  {
    slug: 'osce-station-timing',
    title: 'How to use eight minutes in an OSCE station',
    description: 'A simple plan for an eight-minute OSCE station: what to do outside the door, how to split your time, and how to close when the bell is near.',
    lead: 'Most students who run out of time knew enough to pass. This is a plan for getting what you know across before the bell.',
    published: '2026-12-26',
    updated: '2026-12-26',
    isClinical: false,
    reviewer: null,
    sections: [
      {
        id: 'before',
        title: 'Before you go in',
        body: (
          <>
            <p>Read the task twice. The first time, find out who the patient is. The second time, underline the verb. “Take a history”, “examine” and “explain” are different stations, and a perfect examination scores nothing if you were asked to explain.</p>
            <p>Then decide three things: your opening line, the diagnosis you must not miss, and how you will finish. If you know your ending, you will not be cut off halfway to it.</p>
          </>
        ),
      },
      {
        id: 'split',
        title: 'How to split the time',
        body: (
          <>
            <p>For an eight-minute history or examination, try this:</p>
            <ul>
              <li>
                <strong>First minute:</strong> introduce yourself, check the patient’s name and age, say what you are going to do, and ask permission.
              </li>
              <li>
                <strong>Minutes two to six:</strong> the main task. Start open, then narrow down.
              </li>
              <li>
                <strong>Minute seven:</strong> what you have not covered, starting with anything dangerous.
              </li>
              <li>
                <strong>Last minute:</strong> summarise, say what you think, and say what you would do next.
              </li>
            </ul>
            <p>Your school may use five, seven or ten minutes. Keep the first and last minute, and stretch or shrink the middle.</p>
          </>
        ),
      },
      {
        id: 'aloud',
        title: 'Say it out loud',
        body: (
          <>
            <p>An examiner can only mark what they see or hear. If you look at a patient’s hands and move on, nobody knows what you noticed. Say it: “I am looking at the hands, and I cannot see any clubbing.”</p>
            <p>The same goes for reasoning. “I am asking about your hearing because it helps me tell the causes of dizziness apart” tells the patient why, and tells the examiner that you know.</p>
          </>
        ),
      },
      {
        id: 'lost',
        title: 'When your mind goes blank',
        body: (
          <>
            <p>Stop and summarise. “Let me check that I have understood so far” buys you ten seconds, shows that you were listening, and usually turns up the question you forgot.</p>
            <p>If it does not, ask the patient: “Is there anything else you were worried about, or that I have not asked?” They often have the answer ready.</p>
          </>
        ),
      },
      {
        id: 'close',
        title: 'How to finish',
        body: (
          <>
            <p>When you hear the one-minute warning, stop gathering and start closing. A clear ending has three parts:</p>
            <ul>
              <li>a one-sentence summary of the patient in front of you</li>
              <li>your main diagnosis, one or two others, and why</li>
              <li>what you would do next, including who you would ask for help</li>
            </ul>
            <p>Thank the patient. If the bell goes while you are talking, finish the sentence and stop.</p>
          </>
        ),
      },
      {
        id: 'practise',
        title: 'How to practise',
        body: (
          <>
            <p>Practise against a clock from the start, because time is what changes under pressure. Do the station, mark it, then do the same one again the next day. The second attempt is where the structure sticks.</p>
            <p>
              Our <Link href="/osce-practice">dizziness and vertigo station</Link> has an eight-minute timer and a ten-point mark sheet. Ask a friend to play the patient while you talk it through.
            </p>
            <p>Mark schemes differ between medical schools, so check yours first.</p>
          </>
        ),
      },
    ],
    sources: [],
    next: [
      { href: '/osce-practice', title: 'Practise a timed OSCE station' },
      { href: '/exam-success', title: 'Where students lose marks' },
      { href: '/webinars', title: 'Practise live with a consultant' },
    ],
  },
  {
    slug: 'central-or-peripheral-vertigo',
    title: 'Central or peripheral vertigo? A guide for medical students',
    description: 'How to tell central from peripheral vertigo at the bedside: the history, the red flags, when to use HINTS or Dix-Hallpike, and how to say it in an OSCE.',
    lead: 'Most vertigo comes from the inner ear. The job is to spot the patient whose vertigo is a stroke.',
    published: '2026-12-26',
    updated: '2026-12-26',
    isClinical: true,
    reviewer: null,
    sections: [
      {
        id: 'question',
        title: 'Start with timing and triggers',
        body: (
          <>
            <p>Ask the patient to describe the feeling without using the word “dizzy”. Vertigo is a false sense of movement. Then ask how long it lasts and what sets it off, because those answers decide which bedside test you need.</p>
            <ul>
              <li>
                <strong>Short spells, under two minutes, set off by moving the head:</strong> think of benign paroxysmal positional vertigo (BPPV).
              </li>
              <li>
                <strong>Constant vertigo for hours or days, with nausea and unsteadiness:</strong> this is acute vestibular syndrome. Vestibular neuritis and stroke are both possible.
              </li>
            </ul>
          </>
        ),
      },
      {
        id: 'flags',
        title: 'Red flags for a central cause',
        body: (
          <>
            <p>Look for these before any special test. Any one of them needs urgent senior review and imaging.</p>
            <ul>
              <li>a new focal neurological symptom or sign, such as double vision, slurred speech, trouble swallowing, weakness or numbness</li>
              <li>being unable to stand</li>
              <li>a significant, lasting headache or neck pain</li>
              <li>vertical nystagmus when the patient is at rest</li>
            </ul>
            <p>A normal quick examination does not rule out a stroke in the cerebellum. The signs can be subtle.</p>
          </>
        ),
      },
      {
        id: 'hints',
        title: 'HINTS: only for vertigo that is still going on',
        body: (
          <>
            <p>HINTS stands for head impulse, nystagmus and test of skew. Use it for constant vertigo with nystagmus. In someone with brief spells, or who feels well now, the head impulse test is normal, and you could wrongly call it central.</p>
            <div className="legal-table">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Test</th>
                    <th scope="col">Points to the inner ear</th>
                    <th scope="col">Points to the brain</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <th scope="row">Head impulse</th>
                    <td>Abnormal: the eyes slip, then catch up</td>
                    <td>Normal: the eyes stay on target</td>
                  </tr>
                  <tr>
                    <th scope="row">Nystagmus</th>
                    <td>Horizontal, always beating the same way</td>
                    <td>Changes direction with gaze, or is vertical</td>
                  </tr>
                  <tr>
                    <th scope="row">Test of skew</th>
                    <td>No vertical movement when you cover each eye</td>
                    <td>The eye moves vertically to refix</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              <strong>One central result makes the whole test central.</strong> The head impulse is the part people get backwards: with constant vertigo, a normal result is the worrying one.
            </p>
            <p>“HINTS plus” adds a check for new hearing loss. In this setting, new hearing loss counts as a central sign.</p>
            <p>HINTS is reliable in trained hands. NICE says to use it if someone with training and experience is available. If not, and BPPV or a postural drop in blood pressure does not explain the picture, refer straight away through the local stroke pathway.</p>
          </>
        ),
      },
      {
        id: 'dix',
        title: 'Dix-Hallpike: for short, triggered spells',
        body: (
          <>
            <p>If the spells are brief and set off by movement, and there is no nystagmus at rest, do a Dix-Hallpike test. Upbeating nystagmus with a rotating element supports BPPV of the posterior canal, which is the canal most often involved.</p>
            <p>Do not do it if the patient has an unstable neck.</p>
            <p>
              The <Link href="/anatomy/inner-ear">3D inner ear</Link> shows why position matters: turn the model and see where the posterior canal sits.
            </p>
          </>
        ),
      },
      {
        id: 'say',
        title: 'How to say it in an OSCE',
        body: (
          <>
            <p>Finish with the dangerous diagnosis first, and why you do or do not think it is likely. For example:</p>
            <p>“This is a 65-year-old with sudden, constant vertigo and an unsteady gait. My first concern is a posterior circulation stroke. I would ask for urgent senior review and imaging. Vestibular neuritis is also possible, but I would not settle on it until a central cause has been excluded.”</p>
          </>
        ),
      },
    ],
    sources: [
      { title: 'NICE guideline NG127, Suspected neurological conditions: recognition and referral', href: 'https://www.nice.org.uk/guidance/ng127' },
      { title: 'CMAJ, Diagnosing and managing vertigo: BPPV, vestibular neuritis and stroke (2020)', href: 'https://www.cmaj.ca/content/192/8/E182' },
      { title: 'GPnotebook, HINTS test', href: 'https://gpnotebook.com/pages/neurology/hints-head-impulse-nystagmus-test-ofskew' },
    ],
    next: [
      { href: '/osce-practice', title: 'Practise it as an OSCE station' },
      { href: '/anatomy/inner-ear', title: 'Inner ear anatomy in 3D' },
      { href: '/how-we-teach', title: 'See how we teach vertigo' },
    ],
  },
  {
    slug: 'how-to-read-an-ecg',
    title: 'How to read an ECG: a method for medical students',
    description: 'A step-by-step way to read a 12-lead ECG: check the paper, then rate, rhythm, axis, P waves, PR, QRS, ST, T waves and QT, with normal values.',
    lead: 'Read every ECG in the same order and you will miss less. Here is an order that works, with the numbers to know.',
    published: '2026-12-26',
    updated: '2026-12-26',
    isClinical: true,
    reviewer: null,
    sections: [
      {
        id: 'check',
        title: 'First, check what you are holding',
        body: (
          <>
            <p>Check the patient’s name, the date and time, and whether they had pain when it was taken. Ask for an old ECG to compare.</p>
            <p>Then check the settings. Standard paper runs at 25 mm a second, so one small square is 0.04 seconds and one large square is 0.2 seconds. The standard height is 10 mm for 1 mV.</p>
            <p>The QRS in lead aVR should point down. If it points up, suspect swapped limb leads.</p>
          </>
        ),
      },
      {
        id: 'rate',
        title: 'Rate and rhythm',
        body: (
          <>
            <p>If the rhythm is regular, divide 300 by the number of large squares between two R waves. If it is irregular, count the QRS complexes in 10 seconds (the length of a standard rhythm strip) and multiply by six.</p>
            <p>For rhythm, ask three questions. Is it regular? Is there a P wave before every QRS? Is there a QRS after every P wave?</p>
          </>
        ),
      },
      {
        id: 'axis',
        title: 'Axis',
        body: (
          <>
            <p>Look at leads I and aVF.</p>
            <ul>
              <li>Both up: normal axis.</li>
              <li>I down, aVF up: right axis deviation.</li>
              <li>I up, aVF down: look at lead II. If it is up, the axis is normal. If it is down, there is left axis deviation.</li>
            </ul>
          </>
        ),
      },
      {
        id: 'numbers',
        title: 'The waves and the numbers',
        body: (
          <div className="legal-table">
            <table>
              <thead>
                <tr>
                  <th scope="col">Part</th>
                  <th scope="col">Normal</th>
                  <th scope="col">If it is not</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <th scope="row">P wave</th>
                  <td>Up to 2.5 small squares tall and wide</td>
                  <td>Tall suggests the right atrium is enlarged, wide suggests the left</td>
                </tr>
                <tr>
                  <th scope="row">PR interval</th>
                  <td>3 to 5 small squares (0.12 to 0.20 seconds)</td>
                  <td>Long suggests heart block. Short may mean an extra pathway</td>
                </tr>
                <tr>
                  <th scope="row">QRS width</th>
                  <td>Under 3 small squares (0.12 seconds)</td>
                  <td>Wide suggests bundle branch block or a ventricular rhythm</td>
                </tr>
                <tr>
                  <th scope="row">Q waves</th>
                  <td>Small, or absent</td>
                  <td>A quarter of the R wave height or more may mean an old infarct</td>
                </tr>
                <tr>
                  <th scope="row">QT interval</th>
                  <td>About 10 small squares or less at a normal resting rate</td>
                  <td>It changes with heart rate, so use the corrected value (QTc)</td>
                </tr>
              </tbody>
            </table>
          </div>
        ),
      },
      {
        id: 'st',
        title: 'ST segments and T waves',
        body: (
          <>
            <p>Look at the ST segment in every lead, and think in territories. Changes that matter usually sit in neighbouring leads:</p>
            <ul>
              <li>
                <strong>II, III and aVF:</strong> inferior, usually the right coronary artery
              </li>
              <li>
                <strong>V2 to V4:</strong> anterior and septal, the left anterior descending artery
              </li>
              <li>
                <strong>I, aVL, V5 and V6:</strong> lateral, usually the circumflex or a diagonal branch
              </li>
            </ul>
            <p>
              <strong>ST elevation in neighbouring leads in someone with chest pain is an emergency. Get senior help at once.</strong> A normal ECG does not rule out a heart attack.
            </p>
            <p>
              Not sure which artery runs where? Find them on the <Link href="/anatomy/heart">3D heart</Link>.
            </p>
          </>
        ),
      },
      {
        id: 'present',
        title: 'How to present it',
        body: (
          <>
            <p>Use the same order out loud, and end with what it means for this patient. For example:</p>
            <p>“This is a 12-lead ECG of a 58-year-old with chest pain, taken at 10:15. The rate is 75 and regular, in sinus rhythm, with a normal axis. The PR interval and QRS are normal. There is ST elevation in II, III and aVF, with ST depression in I and aVL. This fits an inferior STEMI, and I would call for senior help immediately.”</p>
          </>
        ),
      },
    ],
    sources: [
      { title: 'Medicine Today, The ECG 3s and 5s: tips for reading ECGs (2018)', href: 'https://cardiology.medicinetoday.com.au/2018/june/regular-series/ecg-3s-and-5s-tips-reading-ecgs' },
      { title: 'LITFL ECG Library, ECG basics', href: 'https://litfl.com/ecg-library/basics/' },
    ],
    next: [
      { href: '/webinars', title: 'Learn ECGs live with a consultant' },
      { href: '/anatomy/heart', title: 'Heart anatomy in 3D' },
      { href: '/courses', title: 'Free courses and case studies' },
    ],
  },
];
