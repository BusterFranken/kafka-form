import type { Level } from './types';

export const LEVELS: Level[] = [
  {
    id: 'tutorial',
    mode: 'word',
    form: {
      title: 'FORM 1-A — PERSONAL DECLARATION',
      subtitle: 'Office of Intake Processing · Section 4(b)',
      body: `
        <p>In accordance with Directive 12.4.1 and pursuant to the Amended Declarations Act
        (Rev. 37), the undersigned is required to complete the below in full. Entries left
        incomplete, illegible, or submitted in a non-conforming format will result in the
        immediate rejection of this Form and any dependent Forms in the undersigned's active
        queue.</p>
        <p class="form-paragraph-num">1. Declarant information</p>
        <p>{{field:name}} is the name under which the undersigned presently operates.</p>
        <p>The reason for submission, stated plainly, is {{field:reason}}.</p>
        <p class="form-paragraph-num">2. Attestation</p>
        <p>The undersigned certifies, under penalty of administrative review, that the
        information above is accurate to the best of the undersigned's current recollection,
        subject to later verification by the Office.</p>
        <p class="small">Form 1-A is not valid without the companion Form(s) referenced in
        Section 9. Submission does not guarantee acceptance, review, or receipt.</p>
      `,
      fields: [
        { id: 'name',   width: 120 },
        { id: 'reason', width: 120 },
      ],
    },
    completionMessage: 'Received. To submit this form, first complete Form 37-B.',
    next: 'form37b',
  },
  {
    id: 'form37b',
    mode: 'word',
    form: {
      title: 'FORM 37-B — DECLARATION OF PRIOR FORM COMPLETION',
      subtitle: 'Required before Form 1-A may be processed · Subsection 9.2',
      body: `
        <p>Per Section 9.2 of the Intake Procedures (as amended), no Form 1-A may be
        processed until the undersigned has filed a Form 37-B acknowledging the existence
        of prior filings. This Form 37-B is itself a prior filing for the purposes of
        Section 9.2 and must be acknowledged by a subsequent Form 37-B where applicable.</p>
        <p class="form-paragraph-num">1. Identifying information</p>
        <p>{{field:birthOfForm}} is the date on which this Form was generated.</p>
        <p>The Supervisor of record: {{field:supervisor}}.</p>
        <p class="form-paragraph-num">2. Prior filings</p>
        <p>The assigned prior Form identifier is {{field:priorFormId}}.</p>
        <p class="small">Forms submitted without a Supervisor entry of any kind will be
        returned, with the exception of Forms submitted on a Wednesday, which will be
        forwarded to Section 11 for further review of the Wednesday designation.</p>
      `,
      fields: [
        { id: 'birthOfForm', width: 100 },
        { id: 'supervisor',  width: 100 },
        { id: 'priorFormId', width: 100 },
      ],
    },
    completionMessage: 'Form 37-B received. Form 37-B has been rejected. Resubmit Form 37-B.',
    next: 'form37b2',
  },
  {
    id: 'form37b2',
    mode: 'letter',
    form: {
      title: 'FORM 37-B (REV.) — LETTER-BY-LETTER RESUBMISSION',
      subtitle: 'Per Directive 12.4(c), resubmissions require character-wise entry',
      body: `
        <p>Pursuant to the Office's determination that prior submissions have been entered
        in an insufficiently deliberate manner, all resubmissions of Form 37-B shall
        henceforth be entered one character at a time. Characters not required by any
        designated field must nevertheless be entered and will accumulate at the floor of
        the page, where they shall remain.</p>
        <p class="form-paragraph-num">1. Initial sequence</p>
        <p>{{field:a}} shall be recorded as the initial letter of the designation.</p>
        <p>Next is {{field:b}}, the secondary initial.</p>
        <p>The tertiary: {{field:c}}, concluding the primary designation.</p>
        <p class="form-paragraph-num">2. Classification</p>
        <p>Fourth, recorded herewith: {{field:d}}, being the classification letter.</p>
        <p>And finally, the concluding letter: {{field:e}}, which ends the entry.</p>
        <p class="small">The above entries shall be construed strictly. By submitting this
        Form, the undersigned waives any claim to clarity.</p>
      `,
      fields: [
        { id: 'a', width: 30 },
        { id: 'b', width: 30 },
        { id: 'c', width: 30 },
        { id: 'd', width: 30 },
        { id: 'e', width: 30 },
      ],
    },
    completionMessage:
      'Submission accepted. Submission has been logged. Your case number is 37-B/37-B/37-B. Proceed to Form 82-M.',
    next: 'form82m',
  },
  {
    id: 'form82m',
    mode: 'letter',
    scrollingInput: true,
    form: {
      title: 'FORM 82-M — MOBILE ENTRY PROCEDURE',
      subtitle: 'Per Directive 14.9, entry shall be conducted under motion',
      body: `
        <p>The Office has determined that prior submissions exhibited a stability of entry
        not consistent with the operational demands of the current cycle. Accordingly,
        all entries in this Form shall be made while the entry apparatus is in motion.
        The undersigned shall compensate for displacement.</p>
        <p>Characters not required by any designated field must nevertheless be entered
        and will accumulate at the floor of the page, where they shall remain.</p>
        <p class="form-paragraph-num">1. Mobile sequence</p>
        <p>{{field:p}} constitutes the opening character.</p>
        <p>Next is {{field:q}}, the secondary character under motion.</p>
        <p>The tertiary character, {{field:r}}, is entered while in transit.</p>
        <p class="form-paragraph-num">2. Terminal letters</p>
        <p>Fourth in the sequence: {{field:s}}, under continued displacement.</p>
        <p>And concluding the present entry: {{field:t}}, in motion.</p>
        <p class="small">The undersigned waives any claim to accuracy of placement.
        Entries falling outside the designated fields shall not be reviewed.</p>
      `,
      fields: [
        { id: 'p', width: 30 },
        { id: 'q', width: 30 },
        { id: 'r', width: 30 },
        { id: 's', width: 30 },
        { id: 't', width: 30 },
      ],
    },
    completionMessage:
      'Entries logged. The cycle is closed. Begin the cycle.',
    next: 'tutorial',
  },
];

export class LevelManager {
  private byId: Map<string, Level>;
  private currentId: string;

  constructor(levels: Level[] = LEVELS, startId = 'tutorial') {
    this.byId = new Map(levels.map((l) => [l.id, l]));
    this.currentId = startId;
  }

  current(): Level {
    const l = this.byId.get(this.currentId);
    if (!l) throw new Error(`Unknown level: ${this.currentId}`);
    return l;
  }

  setCurrent(id: string): Level | null {
    if (!this.byId.has(id)) return null;
    this.currentId = id;
    return this.current();
  }

  advance(): Level | null {
    const n = this.current().next;
    if (!n) return null;
    this.currentId = n;
    return this.current();
  }

  all(): Level[] {
    return [...this.byId.values()];
  }
}
