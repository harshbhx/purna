import { mountSite } from "./components/site/site";
import { learn } from "./lib/words/learn";
import { Family } from "./pages/Family";
import "./styles.css";

mountSite(<Family />, learn);
