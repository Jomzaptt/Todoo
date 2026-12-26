import { Component, type ErrorInfo, type ReactNode } from "react";
import styles from "../App.module.css";

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("Todoo render error:", error, info.componentStack);
  }

  handleReload = () => {
    this.setState({ error: null });
    window.location.reload();
  };

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className={styles.errorBox} role="alert">
        <div className={styles.errorTitle}>页面渲染出现异常</div>
        <div className={styles.errorDetail}>{this.state.error.message || "未知错误"}</div>
        <button type="button" className={styles.retryBtn} onClick={this.handleReload}>
          重新加载
        </button>
      </div>
    );
  }
}
