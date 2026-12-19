// Browser-only test fixture. Run with page.evaluate in a page without network access.
export function mountFixture({ html, data, input, locale, dark, tools, replies, width, downloads }) {
  document.body.style.margin = 0;
  const frame = document.createElement('iframe');
  frame.sandbox = 'allow-scripts';
  frame.style = 'display:block;width:100%;height:1500px;border:none';
  const csp = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:";
  frame.srcdoc = html.replace(
    '<head>',
    '<head><meta http-equiv="Content-Security-Policy" content="' + csp + '">',
  );
  const send = (message) => frame.contentWindow.postMessage({ jsonrpc: '2.0', ...message }, '*');
  const notify = (method, params) => send({ method: 'ui/notifications/' + method, params });
  window.host = { actions: [], notify, send, held: [] };
  window.addEventListener('message', (event) => {
    if (event.source !== frame.contentWindow) return;
    const { id, method, params } = event.data;
    if (method === 'ui/initialize') {
      send({
        id,
        result: {
          protocolVersion: params.protocolVersion,
          hostInfo: { name: 'MCP browser fixture', version: '1.0' },
          hostCapabilities: {
            openLinks: {},
            ...(downloads ? { downloadFile: {} } : {}),
            ...(tools ? { serverTools: {} } : {}),
          },
          hostContext: {
            theme: dark ? 'dark' : 'light',
            locale,
            displayMode: 'inline',
            availableDisplayModes: ['inline', 'fullscreen'],
            containerDimensions: { width },
          },
        },
      });
    } else if (method === 'ui/notifications/initialized') {
      notify('tool-input', { arguments: input });
      notify('tool-result', data);
    } else if (method === 'ui/notifications/size-changed') {
      if (params.height) frame.style.height = Math.ceil(params.height) + 'px';
    } else if (id !== undefined) {
      window.host.actions.push({ method, params });
      if (method === 'tools/call') {
        const response = replies.shift();
        if (response) send({ id, result: response });
        else window.host.held.push(id);
      } else if (method === 'ui/request-display-mode') {
        send({ id, result: { mode: params.mode } });
        notify('host-context-changed', { displayMode: params.mode });
      } else send({ id, result: {} });
    }
  });
  (document.querySelector('[data-mcp-frame]') ?? document.body).append(frame);
}
