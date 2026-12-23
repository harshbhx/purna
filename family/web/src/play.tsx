import { mountSite } from "./components/site/site";
import { learn } from "./lib/words/learn";
import { Play } from "./pages/Play";
import "./styles.css";

mountSite(<Play />, learn);
