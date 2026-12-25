import { libraryMeta } from "../library";
import type { Lab3DSummary } from "../labs3dSetup";
import { NO_LEFT_OUT_RECORD, teacherNoteFor } from "../teacherNotes";
import { Icon } from "../ui/Icon";

/**
 * "For the teacher" on a shipped experiment's intro page (S22-teacher-notes, 2026-12-14): what students do, about how
 * long it takes and its level, what the 3D version leaves out compared with the wet lab, and the classroom values the
 * teacher sets. It sits on the intro page because that is where the teacher already reads the parts and goes on to
 * set the classroom values. It starts closed, so a student who opens the experiment meets the parts first. The
 * classroom values are named, not given: some defaults are the results the model produces.
 */
export const TeacherNotes = ({ summary }: { summary: Pick<Lab3DSummary, "id" | "minutes" | "level" | "setup"> }) => {
  const note = teacherNoteFor(summary.id);
  if (!note) return null;
  const meta = libraryMeta(summary);
  return (
    <details className="s3d-teachernotes">
      <summary><Icon name="book" size={15} />For the teacher</summary>
      <div className="s3d-teachernotes__body">
        <section>
          <h2>What students do</h2>
          <p>{note.studentsDo}</p>
        </section>
        <section>
          <h2>Time and level</h2>
          <p>{meta ?? "This experiment gives no time estimate or level."}{meta && summary.minutes !== undefined ? " (time at the simulated bench, estimated from its steps)" : ""}</p>
        </section>
        <section>
          <h2>What the 3D version leaves out</h2>
          {note.leftOut.length ? (
            <ul>{note.leftOut.map((item) => <li key={item}>{item}</li>)}</ul>
          ) : <p>{NO_LEFT_OUT_RECORD}</p>}
        </section>
        <section>
          <h2>Classroom values you set</h2>
          {summary.setup.length ? (
            <>
              <p>On the setup page, before students start. The approved defaults are filled in.</p>
              <ul>{summary.setup.map((field) => <li key={field.id}>{field.label}{field.unit ? ` (${field.unit})` : ""}</li>)}</ul>
            </>
          ) : <p>None: this experiment starts without a setup page.</p>}
        </section>
      </div>
    </details>
  );
};
