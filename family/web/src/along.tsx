import { mountSite } from "./components/site/site";
import { learn } from "./lib/words/learn";
import { Along } from "./pages/Along";
import "./styles.css";

mountSite(<Along />, learn);
