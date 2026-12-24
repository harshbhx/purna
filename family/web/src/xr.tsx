import { mountSite } from "./components/site/site";
import { learn } from "./lib/words/learn";
import { Xr } from "./pages/Xr";
import "./styles.css";

mountSite(<Xr />, learn);
