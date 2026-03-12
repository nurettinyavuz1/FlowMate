import React from 'react';

export default class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(error, info) {
    try { console.error('UI Error:', error, info); } catch (e) { console.debug(e); }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: 16, border: '1px solid rgba(200,200,255,0.3)', borderRadius: 12, background: 'rgba(20,22,40,0.5)', color: '#e4e7ff' }}>
          <div style={{ fontWeight: 700, marginBottom: 6 }}>Bir hata oluştu</div>
          <div style={{ fontSize: 12, color: '#9aa3c9' }}>Sayfa yeniden yükleniyor...</div>
          <script dangerouslySetInnerHTML={{ __html: 'setTimeout(()=>location.reload(),1500)' }} />
        </div>
      );
    }
    return this.props.children;
  }
}
