import { createContext } from "react";
import type { ResultsSource } from "../experiment/results";

/**
 * Set by a shared experiment's page (stage S13) around its Player3D: the results sheet then offers the student a
 * results file to download and hand to the teacher. Elsewhere it is unset and the sheet is as it was.
 */
export const SharedResultsContext = createContext<ResultsSource | undefined>(undefined);
