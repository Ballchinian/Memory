import { useNavigation } from "react-router";
import "./loading-bar.css";

export function LoadingBar() {
  const { state } = useNavigation();
  return state === "idle" ? null : (
    <div aria-label="Loading" className="loading-bar" role="progressbar" />
  );
}
