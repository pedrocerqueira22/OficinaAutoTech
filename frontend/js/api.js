// Centralizador de chamadas HTTP (Fetch API) e utilitários de UI

const API_BASE = 'https://oficinaautotech.onrender.com/api';

export const api = {
  async get(endpoint) {
    const res = await fetch(`${API_BASE}${endpoint}`);
    if (!res.ok) {
      const err = await res.json().catch(() => ({ erro: 'Falha na requisição' }));
      throw new Error(err.erro || err.detalhe || 'Erro ao carregar dados');
    }
    return res.json();
  },

  async post(endpoint, data) {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ erro: 'Falha ao salvar dados' }));
      throw new Error(err.erro || err.detalhe || 'Erro na operação POST');
    }
    return res.json();
  },

  async put(endpoint, data) {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ erro: 'Falha ao atualizar dados' }));
      throw new Error(err.erro || err.detalhe || 'Erro na operação PUT');
    }
    return res.json();
  },

  async patch(endpoint, data) {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ erro: 'Falha ao atualizar status' }));
      throw new Error(err.erro || err.detalhe || 'Erro na operação PATCH');
    }
    return res.json();
  },

  async delete(endpoint) {
    const res = await fetch(`${API_BASE}${endpoint}`, {
      method: 'DELETE'
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({ erro: 'Falha ao excluir registro' }));
      throw new Error(err.erro || err.detalhe || 'Erro na operação DELETE');
    }
    return true;
  }
};

export function showToast(mensagem, tipo = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `toast toast-${tipo}`;
  toast.innerHTML = `
    <div style="font-weight: 700; margin-bottom: 2px;">
      ${tipo === 'success' ? '✓ Sucesso' : tipo === 'error' ? '✕ Atenção' : 'ℹ Informação'}
    </div>
    <div>${mensagem}</div>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transition = 'opacity 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

export function setButtonLoading(btn, isLoading, loadingText = 'Salvando...') {
  if (!btn) return;
  if (isLoading) {
    btn.dataset.originalHtml = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> ${loadingText}`;
  } else {
    btn.disabled = false;
    if (btn.dataset.originalHtml) {
      btn.innerHTML = btn.dataset.originalHtml;
    }
  }
}

export function showFormError(elementId, message = '') {
  const el = document.getElementById(elementId);
  if (!el) return;
  if (message) {
    el.textContent = message;
    el.style.display = 'block';
  } else {
    el.textContent = '';
    el.style.display = 'none';
  }
}

export function formatCurrency(valor) {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(Number(valor) || 0);
}

export function formatDate(dataISO) {
  if (!dataISO) return '-';
  const d = new Date(dataISO);
  return d.toLocaleDateString('pt-BR') + ' ' + d.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
}
