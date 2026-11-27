import { useEffect, useMemo, useRef, useState } from "react";
import { downloadJson } from "../../../studio/importExport";
import type { Catalogue } from "../../experiment/catalogue";
import { slugOf, type ExperimentDocument } from "../../experiment/document";
import { canUseShareLinks, encodeShareLink, LINK_LENGTH_LIMIT, packShared, sharedFileText } from "../../experiment/share";
import { Icon } from "../../ui/Icon";
import { Dialog } from "../StudioDialogs";

/** The file a teacher hands out: "Intro filtration" is `intro-filtration.shared-experiment.json`. */
export const sharedFileName = (document: ExperimentDocument): string => `${slugOf(document.title, document.id)}.shared-experiment.json`;

/** The app's own address, without any route, for a link to open in. */
const appAddress = (): string => `${window.location.origin}${window.location.pathname}`;

type LinkState = { kind: "making" } | { kind: "made"; link: string } | { kind: "none"; reason: string };

/**
 * Share (stage S13): the experiment as a link and as a file, for students. The Studio offers it only when its check
 * says students can complete the experiment. Both carry the document and the parts library's version, never a
 * compiled experiment: the student's browser rebuilds and checks it (`experiment/share.ts`). Nothing is uploaded;
 * the experiment travels inside the link itself.
 */
export const ShareDialog = ({ document, catalogue, onSaved, onClose }: {
  document: ExperimentDocument;
  catalogue: Catalogue;
  onSaved: (fileName: string) => void;
  onClose: () => void;
}) => {
  const shared = useMemo(() => packShared(document, catalogue), [document, catalogue]);
  const [link, setLink] = useState<LinkState>(() => (canUseShareLinks()
    ? { kind: "making" } : { kind: "none", reason: "This browser cannot make experiment links. Share the file instead." }));
  const [copied, setCopied] = useState<"yes" | "select">();
  const linkRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!canUseShareLinks()) return undefined;
    let live = true;
    encodeShareLink(shared, appAddress()).then(
      (made) => { if (live) setLink({ kind: "made", link: made }); },
      () => { if (live) setLink({ kind: "none", reason: "The link could not be made. Share the file instead." }); },
    );
    return () => { live = false; };
  }, [shared]);

  const copy = async () => {
    if (link.kind !== "made") return;
    try {
      await navigator.clipboard.writeText(link.link);
      setCopied("yes");
    } catch {
      // No clipboard here (an insecure page, or permission refused): select it for the teacher to copy.
      linkRef.current?.select();
      setCopied("select");
    }
  };
  const saveFile = () => {
    const name = sharedFileName(document);
    downloadJson(name, sharedFileText(shared));
    onSaved(name);
  };
  const tooLong = link.kind === "made" && link.link.length > LINK_LENGTH_LIMIT;

  return (
    <Dialog eyebrow="Share" title="Share with students" onClose={onClose} wide
      footer={<button type="button" className="s3d-button" onClick={onClose}>Close</button>}>
      <p>
        The link and the file each carry the whole of “{document.title}”: its parts, steps, values and the model answers
        the check uses. Anyone who has either can open the experiment, and a student who looks inside could read the
        model answers. Nothing is uploaded; the experiment travels inside the link itself.
      </p>
      <section className="s3d-share" aria-labelledby="s3d-share-link">
        <div id="s3d-share-link" className="s3d-eyebrow">Link</div>
        {link.kind === "making" ? <p className="s3d-small">Making the link…</p> : null}
        {link.kind === "none" ? <div className="s3d-diag is-warning" role="status"><Icon name="warn" /><div>{link.reason}</div></div> : null}
        {link.kind === "made" ? (
          <>
            <textarea ref={linkRef} className="s3d-share__link s3d-mono" readOnly rows={3} value={link.link} aria-label="Link to the experiment"
              onFocus={(event) => event.currentTarget.select()} />
            <div className="s3d-share__row">
              <button type="button" className="s3d-button s3d-button--primary" onClick={() => void copy()}><Icon name="link" />Copy link</button>
              <span className="s3d-small" role="status">
                {copied === "yes" ? "Copied. " : copied === "select" ? "Press Ctrl+C to copy the selected link. " : ""}
                {link.link.length.toLocaleString("en-US")} characters
              </span>
            </div>
            {/* M10 of the fidelity review of S00–S20 (2026-11-27): 3D is off by default (`VITE_STUDIO_3D_V1`), and a copy
                without it sends `#/3d/open` to its home page, where no 3D code runs to say why. */}
            <p className="s3d-small">
              The link opens this copy of Lab Studio, at the address it starts with, where 3D is turned on. A copy of Lab Studio
              without 3D turned on opens its home page instead of the experiment.
            </p>
            {tooLong ? (
              <div className="s3d-diag is-warning" role="status">
                <Icon name="warn" />
                <div>This link is longer than {LINK_LENGTH_LIMIT.toLocaleString("en-US")} characters. Some messaging tools and browsers cut links this long, so share the file instead.</div>
              </div>
            ) : null}
          </>
        ) : null}
      </section>
      <section className="s3d-share" aria-labelledby="s3d-share-file">
        <div id="s3d-share-file" className="s3d-eyebrow">File</div>
        <p className="s3d-small">Students open the file from the Lab Studio 3D home page, with “Open an experiment file”.</p>
        <div className="s3d-share__row">
          <button type="button" className="s3d-button" onClick={saveFile}><Icon name="download" />Download the file</button>
          <span className="s3d-small">{sharedFileName(document)}</span>
        </div>
      </section>
    </Dialog>
  );
};
