const STORAGE_KEY = 'crp_state_v1'

function qs(sel, root = document) {
  return root.querySelector(sel)
}

function qsa(sel, root = document) {
  return Array.from(root.querySelectorAll(sel))
}

function getQueryParam(name) {
  const url = new URL(window.location.href)
  return url.searchParams.get(name)
}

function formatCny(v) {
  const n = Number(v)
  if (Number.isNaN(n)) return '-'
  return `¥${n.toLocaleString('zh-CN')}`
}

function uid(prefix) {
  return `${prefix}_${Math.random().toString(16).slice(2)}_${Date.now().toString(16)}`
}

function seedState() {
  const base = {
    role: null,
    join: {
      supplier: { status: 'none', form: null, updatedAt: null },
      channel: { status: 'none', form: null, updatedAt: null },
    },
    vendors: [
      { id: 'v_1', name: '星云智造', city: '上海', contact: '李经理 13700001111', tags: ['工厂直供', '7天交付', '支持贴牌'] },
      { id: 'v_2', name: '云杉数科', city: '深圳', contact: '王经理 13600002222', tags: ['现货库存', '售后完善', '区域保护'] },
    ],
    products: [
      { id: 'p_101', vendorId: 'v_1', name: '智能门锁 S1', price: 399, commission: 15, stock: 120, status: 'on', tags: ['爆款', '安装快'], highlights: ['指纹+密码+NFC三合一', '适配主流门型', '支持渠道价与批采价'] },
      { id: 'p_102', vendorId: 'v_1', name: '家用路由器 AX3000', price: 269, commission: 12, stock: 80, status: 'on', tags: ['高复购', '低退货'], highlights: ['双频并发', '简单易上手', '售后支持远程排障'] },
      { id: 'p_201', vendorId: 'v_2', name: '桌面轻量打印机 P2', price: 599, commission: 18, stock: 45, status: 'on', tags: ['商用', '利润高'], highlights: ['耗材成本低', '可提供物料设计模板', '支持API对接出单'] },
      { id: 'p_202', vendorId: 'v_2', name: '户外电源 600W', price: 1299, commission: 10, stock: 30, status: 'off', tags: ['季节性'], highlights: ['多口输出', '支持快充', '可做渠道专属包装'] },
    ],
    channel: {
      favorites: ['p_101'],
      applications: {
        p_201: { status: 'pending', appliedAt: Date.now() - 86400000 },
      },
    },
  }
  return base
}

function loadState() {
  const raw = localStorage.getItem(STORAGE_KEY)
  if (!raw) {
    const seeded = seedState()
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded))
    return seeded
  }
  try {
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') throw new Error('invalid')
    return parsed
  } catch {
    const seeded = seedState()
    localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded))
    return seeded
  }
}

function saveState(state) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
}

function resetState() {
  localStorage.removeItem(STORAGE_KEY)
  const seeded = seedState()
  localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded))
  return seeded
}

function setRole(role) {
  const state = loadState()
  state.role = role
  saveState(state)
}

function roleLabel(role) {
  if (role === 'supplier') return '当前：供应商端'
  if (role === 'channel') return '当前：渠道商端'
  return ''
}

function mountRoleBadge() {
  const state = loadState()
  const badge = qs('#roleBadge')
  if (!badge) return
  if (!state.role) {
    badge.classList.add('hidden')
    return
  }
  badge.textContent = roleLabel(state.role)
  badge.classList.remove('hidden')
}

function mountSwitchRole() {
  const btn = qs('#switchRole')
  if (!btn) return
  btn.addEventListener('click', () => {
    const state = loadState()
    const next = state.role === 'supplier' ? 'channel' : 'supplier'
    setRole(next)
    mountRoleBadge()
    if (next === 'supplier') window.location.href = 'supplier.html'
    else window.location.href = 'channel.html'
  })
}

function guardRole(expected) {
  const state = loadState()
  const guard = qs('#roleGuard')
  if (!guard) return true
  if (state.role === expected) {
    guard.classList.add('hidden')
    return true
  }
  guard.classList.remove('hidden')
  const title = expected === 'supplier' ? '供应商端' : '渠道商端'
  guard.innerHTML = `
    <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <div class="text-sm font-medium">当前身份不匹配</div>
        <div class="mt-1 text-sm text-amber-900/80">你正在访问“${title}”。建议先选择对应身份，或点击切换。</div>
      </div>
      <div class="flex flex-col gap-2 sm:flex-row">
        <a class="rounded-2xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800" href="index.html">去选择身份</a>
        <button id="guardSwitch" class="rounded-2xl border border-amber-200 bg-white px-4 py-2 text-sm font-medium hover:bg-amber-100" type="button">切换到${title}</button>
      </div>
    </div>
  `
  const btn = qs('#guardSwitch', guard)
  btn.addEventListener('click', () => {
    setRole(expected)
    mountRoleBadge()
    window.location.reload()
  })
  return false
}

function findProduct(state, id) {
  return state.products.find((p) => p.id === id) || null
}

function findVendor(state, id) {
  return state.vendors.find((v) => v.id === id) || null
}

function ensureChannelShape(state) {
  if (!state.channel) state.channel = { favorites: [], applications: {} }
  if (!Array.isArray(state.channel.favorites)) state.channel.favorites = []
  if (!state.channel.applications || typeof state.channel.applications !== 'object') state.channel.applications = {}
  return state
}

function setToast(text) {
  const toast = qs('#toast')
  if (!toast) return
  toast.textContent = text
  toast.classList.remove('hidden')
  setTimeout(() => {
    toast.classList.add('hidden')
  }, 1400)
}

function mountGlobalReset() {
  const btn = qs('#resetState')
  if (!btn) return
  btn.addEventListener('click', () => {
    resetState()
    window.location.reload()
  })
}

function initIndex() {
  const supplierBtn = qs('#chooseSupplier')
  const channelBtn = qs('#chooseChannel')
  if (supplierBtn) {
    supplierBtn.addEventListener('click', () => {
      setRole('supplier')
      window.location.href = 'supplier.html'
    })
  }
  if (channelBtn) {
    channelBtn.addEventListener('click', () => {
      setRole('channel')
      window.location.href = 'channel.html'
    })
  }
}

function joinKeyByType(type) {
  return type === 'supplier' ? 'supplier' : 'channel'
}

function joinTypeLabel(type) {
  return type === 'supplier' ? '供应商入驻' : '渠道商入驻'
}

function joinStatusLabel(status) {
  if (status === 'none') return '未提交'
  if (status === 'pending') return '待审核'
  if (status === 'approved') return '已通过'
  return '-'
}

function initJoin() {
  let type = 'supplier'
  const tabSupplier = qs('#tabSupplier')
  const tabChannel = qs('#tabChannel')
  const form = qs('#joinForm')
  const statusBox = qs('#joinStatus')
  const btnApprove = qs('#simulateApprove')
  const btnReset = qs('#resetJoin')

  function setTab(next) {
    type = next
    const active = 'bg-slate-900 text-white'
    const idle = 'text-slate-700 hover:bg-slate-100'
    if (type === 'supplier') {
      tabSupplier.className = `rounded-xl px-4 py-2 text-sm font-medium ${active}`
      tabChannel.className = `rounded-xl px-4 py-2 text-sm font-medium ${idle}`
    } else {
      tabChannel.className = `rounded-xl px-4 py-2 text-sm font-medium ${active}`
      tabSupplier.className = `rounded-xl px-4 py-2 text-sm font-medium ${idle}`
    }
    syncFromState()
  }

  function syncFromState() {
    const state = loadState()
    const entry = state.join[joinKeyByType(type)]
    const updatedAt = entry.updatedAt ? new Date(entry.updatedAt).toLocaleString('zh-CN') : '-'
    statusBox.innerHTML = `
      <div class="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div class="text-sm font-medium">${joinTypeLabel(type)}：${joinStatusLabel(entry.status)}</div>
          <div class="mt-1 text-xs text-slate-500">最后更新：${updatedAt}</div>
        </div>
        <div class="flex gap-2">
          <a class="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium hover:bg-slate-100" href="${type === 'supplier' ? 'supplier.html' : 'channel.html'}">进入对应端</a>
        </div>
      </div>
    `

    const pref = entry.form
    if (!pref) {
      form.reset()
      return
    }
    qsa('input[name]', form).forEach((el) => {
      el.value = pref[el.name] || ''
    })
  }

  tabSupplier.addEventListener('click', () => setTab('supplier'))
  tabChannel.addEventListener('click', () => setTab('channel'))

  form.addEventListener('submit', (e) => {
    e.preventDefault()
    const data = Object.fromEntries(new FormData(form).entries())
    const state = loadState()
    state.join[joinKeyByType(type)] = { status: 'pending', form: data, updatedAt: Date.now() }
    saveState(state)
    syncFromState()
  })

  btnApprove.addEventListener('click', () => {
    const state = loadState()
    const entry = state.join[joinKeyByType(type)]
    if (entry.status === 'none') {
      state.join[joinKeyByType(type)] = { status: 'approved', form: null, updatedAt: Date.now() }
    } else {
      entry.status = 'approved'
      entry.updatedAt = Date.now()
    }
    saveState(state)
    syncFromState()
  })

  btnReset.addEventListener('click', () => {
    const state = loadState()
    state.join[joinKeyByType(type)] = { status: 'none', form: null, updatedAt: Date.now() }
    saveState(state)
    syncFromState()
  })

  setTab('supplier')
}

function supplierJoinStatus(state) {
  return state.join && state.join.supplier ? state.join.supplier.status : 'none'
}

function channelJoinStatus(state) {
  return state.join && state.join.channel ? state.join.channel.status : 'none'
}

function initSupplier() {
  guardRole('supplier')
  const metricProducts = qs('#metricProducts')
  const metricApps = qs('#metricApps')
  const metricJoin = qs('#metricJoin')
  const table = qs('#productTable')
  const addForm = qs('#addProductForm')
  const appsList = qs('#appsList')
  const simulateInbound = qs('#simulateInbound')

  function computeAppsCount(state) {
    const apps = Object.values((state.channel && state.channel.applications) || {})
    return apps.length
  }

  function renderMetrics() {
    const state = loadState()
    ensureChannelShape(state)
    metricProducts.textContent = state.products.filter((p) => p.status === 'on').length.toString()
    metricApps.textContent = computeAppsCount(state).toString()
    metricJoin.textContent = joinStatusLabel(supplierJoinStatus(state))
  }

  function renderTable() {
    const state = loadState()
    table.innerHTML = ''
    state.products
      .slice()
      .sort((a, b) => (a.status === b.status ? a.name.localeCompare(b.name, 'zh') : a.status === 'on' ? -1 : 1))
      .forEach((p) => {
        const tr = document.createElement('tr')
        tr.innerHTML = `
          <td class="px-4 py-3">
            <div class="font-medium">${p.name}</div>
            <div class="mt-1 text-xs text-slate-500">ID：${p.id}</div>
          </td>
          <td class="px-4 py-3">${formatCny(p.price)}</td>
          <td class="px-4 py-3">${Number(p.commission).toFixed(0)}%</td>
          <td class="px-4 py-3">${p.stock}</td>
          <td class="px-4 py-3">
            <span class="inline-flex rounded-full px-2 py-1 text-xs font-medium ${p.status === 'on' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-700'}">${p.status === 'on' ? '上架中' : '已下架'}</span>
          </td>
          <td class="px-4 py-3 text-right">
            <div class="flex justify-end gap-2">
              <a class="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium hover:bg-slate-100" href="product.html?id=${encodeURIComponent(p.id)}">查看详情</a>
              <button data-toggle="${p.id}" class="rounded-xl bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800" type="button">${p.status === 'on' ? '下架' : '上架'}</button>
            </div>
          </td>
        `
        table.appendChild(tr)
      })

    qsa('[data-toggle]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-toggle')
        const state = loadState()
        const p = findProduct(state, id)
        if (!p) return
        p.status = p.status === 'on' ? 'off' : 'on'
        saveState(state)
        renderMetrics()
        renderTable()
      })
    })
  }

  function renderApps() {
    const state = loadState()
    ensureChannelShape(state)
    const apps = state.channel.applications
    const entries = Object.entries(apps)
      .map(([productId, v]) => ({ productId, ...v }))
      .sort((a, b) => (b.appliedAt || 0) - (a.appliedAt || 0))

    if (entries.length === 0) {
      appsList.innerHTML = '<div class="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">暂无渠道分销申请。可点击“模拟收到新申请”。</div>'
      return
    }

    appsList.innerHTML = ''
    entries.forEach((a) => {
      const p = findProduct(state, a.productId)
      const status = a.status || 'pending'
      const badge = status === 'approved' ? 'bg-emerald-50 text-emerald-700' : status === 'rejected' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'
      const label = status === 'approved' ? '已通过' : status === 'rejected' ? '已拒绝' : '待审核'
      const card = document.createElement('div')
      card.className = 'rounded-2xl border border-slate-200 bg-white p-4'
      card.innerHTML = `
        <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div class="text-sm font-medium">${p ? p.name : a.productId}</div>
            <div class="mt-1 text-xs text-slate-500">申请时间：${a.appliedAt ? new Date(a.appliedAt).toLocaleString('zh-CN') : '-'}</div>
          </div>
          <div class="flex items-center gap-2">
            <span class="inline-flex rounded-full px-2 py-1 text-xs font-medium ${badge}">${label}</span>
            <button data-approve="${a.productId}" class="rounded-xl bg-slate-900 px-3 py-2 text-xs font-medium text-white hover:bg-slate-800" type="button">通过</button>
            <button data-reject="${a.productId}" class="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium hover:bg-slate-100" type="button">拒绝</button>
          </div>
        </div>
      `
      appsList.appendChild(card)
    })

    qsa('[data-approve]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-approve')
        const state = loadState()
        ensureChannelShape(state)
        state.channel.applications[id] = { ...(state.channel.applications[id] || {}), status: 'approved', appliedAt: state.channel.applications[id]?.appliedAt || Date.now() }
        saveState(state)
        renderMetrics()
        renderApps()
      })
    })

    qsa('[data-reject]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-reject')
        const state = loadState()
        ensureChannelShape(state)
        state.channel.applications[id] = { ...(state.channel.applications[id] || {}), status: 'rejected', appliedAt: state.channel.applications[id]?.appliedAt || Date.now() }
        saveState(state)
        renderMetrics()
        renderApps()
      })
    })
  }

  addForm.addEventListener('submit', (e) => {
    e.preventDefault()
    const data = Object.fromEntries(new FormData(addForm).entries())
    const state = loadState()
    const vendorId = state.vendors[0] ? state.vendors[0].id : 'v_1'
    state.products.unshift({
      id: uid('p'),
      vendorId,
      name: String(data.name || '').trim(),
      price: Number(data.price || 0),
      commission: Number(data.commission || 0),
      stock: Number(data.stock || 0),
      status: 'on',
      tags: ['新上架'],
      highlights: ['支持分销政策配置', '可随时上下架', '可在渠道端看到该产品'],
    })
    saveState(state)
    addForm.reset()
    renderMetrics()
    renderTable()
  })

  simulateInbound.addEventListener('click', () => {
    const state = loadState()
    ensureChannelShape(state)
    const pick = state.products.filter((p) => p.status === 'on')
    const target = pick[Math.floor(Math.random() * pick.length)] || state.products[0]
    if (!target) return
    state.channel.applications[target.id] = { status: 'pending', appliedAt: Date.now() }
    saveState(state)
    renderMetrics()
    renderApps()
  })

  renderMetrics()
  renderTable()
  renderApps()
}

function initChannel() {
  guardRole('channel')
  const metricAvailable = qs('#metricAvailable')
  const metricFav = qs('#metricFav')
  const metricApps = qs('#metricApps')
  const grid = qs('#productGrid')
  const myApps = qs('#myApps')
  const searchInput = qs('#searchInput')
  const filterStatus = qs('#filterStatus')

  function filteredProducts(state) {
    ensureChannelShape(state)
    const query = (searchInput.value || '').trim().toLowerCase()
    const filter = filterStatus.value
    return state.products
      .filter((p) => p.status === 'on')
      .filter((p) => {
        if (!query) return true
        const v = findVendor(state, p.vendorId)
        const blob = `${p.name} ${(v && v.name) || ''}`.toLowerCase()
        return blob.includes(query)
      })
      .filter((p) => {
        if (filter === 'all') return true
        if (filter === 'favorited') return state.channel.favorites.includes(p.id)
        if (filter === 'applied') return Boolean(state.channel.applications[p.id])
        return true
      })
  }

  function renderMetrics() {
    const state = loadState()
    ensureChannelShape(state)
    metricAvailable.textContent = state.products.filter((p) => p.status === 'on').length.toString()
    metricFav.textContent = state.channel.favorites.length.toString()
    metricApps.textContent = Object.keys(state.channel.applications).length.toString()
  }

  function renderGrid() {
    const state = loadState()
    ensureChannelShape(state)
    const list = filteredProducts(state)
    if (list.length === 0) {
      grid.innerHTML = '<div class="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600 sm:col-span-2 lg:col-span-3">未找到匹配的产品。</div>'
      return
    }
    grid.innerHTML = ''
    list.forEach((p) => {
      const v = findVendor(state, p.vendorId)
      const isFav = state.channel.favorites.includes(p.id)
      const app = state.channel.applications[p.id]
      const appStatus = app ? app.status : null
      const badge = appStatus === 'approved' ? 'bg-emerald-50 text-emerald-700' : appStatus === 'rejected' ? 'bg-rose-50 text-rose-700' : appStatus === 'pending' ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-700'
      const label = appStatus === 'approved' ? '已通过' : appStatus === 'rejected' ? '已拒绝' : appStatus === 'pending' ? '审核中' : '未申请'

      const card = document.createElement('div')
      card.className = 'rounded-3xl border border-slate-200 bg-white p-5'
      card.innerHTML = `
        <div class="flex items-start justify-between gap-3">
          <div>
            <div class="text-sm font-medium">${p.name}</div>
            <div class="mt-1 text-xs text-slate-500">供应商：${v ? v.name : '-'}</div>
          </div>
          <span class="inline-flex shrink-0 rounded-full px-2 py-1 text-xs font-medium ${badge}">${label}</span>
        </div>
        <div class="mt-4 grid gap-3 sm:grid-cols-3">
          <div class="rounded-2xl border border-slate-200 bg-slate-50 p-3">
            <div class="text-xs text-slate-600">售价</div>
            <div class="mt-1 text-sm font-semibold">${formatCny(p.price)}</div>
          </div>
          <div class="rounded-2xl border border-slate-200 bg-slate-50 p-3">
            <div class="text-xs text-slate-600">佣金</div>
            <div class="mt-1 text-sm font-semibold">${Number(p.commission).toFixed(0)}%</div>
          </div>
          <div class="rounded-2xl border border-slate-200 bg-slate-50 p-3">
            <div class="text-xs text-slate-600">库存</div>
            <div class="mt-1 text-sm font-semibold">${p.stock}</div>
          </div>
        </div>
        <div class="mt-4 flex flex-wrap gap-2">
          <button data-fav="${p.id}" class="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-100" type="button">${isFav ? '取消收藏' : '收藏'}</button>
          <button data-apply="${p.id}" class="rounded-2xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800" type="button">申请分销</button>
          <a class="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-100" href="product.html?id=${encodeURIComponent(p.id)}">查看详情</a>
        </div>
      `
      grid.appendChild(card)
    })

    qsa('[data-fav]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-fav')
        const state = loadState()
        ensureChannelShape(state)
        const idx = state.channel.favorites.indexOf(id)
        if (idx >= 0) state.channel.favorites.splice(idx, 1)
        else state.channel.favorites.unshift(id)
        saveState(state)
        renderMetrics()
        renderGrid()
      })
    })

    qsa('[data-apply]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-apply')
        const state = loadState()
        ensureChannelShape(state)
        const joinOk = channelJoinStatus(state) === 'approved'
        if (!joinOk) {
          window.location.href = 'join.html'
          return
        }
        state.channel.applications[id] = { status: 'pending', appliedAt: Date.now() }
        saveState(state)
        renderMetrics()
        renderGrid()
        renderMyApps()
      })
    })
  }

  function renderMyApps() {
    const state = loadState()
    ensureChannelShape(state)
    const list = Object.entries(state.channel.applications)
      .map(([productId, v]) => ({ productId, ...v }))
      .sort((a, b) => (b.appliedAt || 0) - (a.appliedAt || 0))

    if (list.length === 0) {
      myApps.innerHTML = '<div class="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">你还没有分销申请。</div>'
      return
    }

    myApps.innerHTML = ''
    list.forEach((a) => {
      const p = findProduct(state, a.productId)
      const status = a.status || 'pending'
      const badge = status === 'approved' ? 'bg-emerald-50 text-emerald-700' : status === 'rejected' ? 'bg-rose-50 text-rose-700' : 'bg-amber-50 text-amber-700'
      const label = status === 'approved' ? '已通过' : status === 'rejected' ? '已拒绝' : '审核中'
      const card = document.createElement('div')
      card.className = 'rounded-2xl border border-slate-200 bg-white p-4'
      card.innerHTML = `
        <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div class="text-sm font-medium">${p ? p.name : a.productId}</div>
            <div class="mt-1 text-xs text-slate-500">申请时间：${a.appliedAt ? new Date(a.appliedAt).toLocaleString('zh-CN') : '-'}</div>
          </div>
          <div class="flex items-center gap-2">
            <span class="inline-flex rounded-full px-2 py-1 text-xs font-medium ${badge}">${label}</span>
            <a class="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium hover:bg-slate-100" href="product.html?id=${encodeURIComponent(a.productId)}">查看详情</a>
          </div>
        </div>
      `
      myApps.appendChild(card)
    })
  }

  function bind() {
    searchInput.addEventListener('input', () => renderGrid())
    filterStatus.addEventListener('change', () => renderGrid())
  }

  renderMetrics()
  renderGrid()
  renderMyApps()
  bind()
}

function initProduct() {
  const id = getQueryParam('id')
  const state = loadState()
  ensureChannelShape(state)
  const p = id ? findProduct(state, id) : null
  if (!p) {
    const shell = qs('#productShell')
    shell.innerHTML = '<div class="rounded-3xl border border-slate-200 bg-white p-6 text-sm text-slate-600 lg:col-span-3">未找到该产品。请从选品列表进入。</div>'
    return
  }

  const v = findVendor(state, p.vendorId)
  const role = state.role
  const isChannel = role === 'channel'
  const isSupplier = role === 'supplier'
  qs('#pName').textContent = p.name
  qs('#pPrice').textContent = formatCny(p.price)
  qs('#pCommission').textContent = `${Number(p.commission).toFixed(0)}%`
  qs('#pStock').textContent = String(p.stock)

  const tags = qs('#pTags')
  tags.innerHTML = ''
  ;(p.tags || []).forEach((t) => {
    const el = document.createElement('span')
    el.className = 'inline-flex rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700'
    el.textContent = t
    tags.appendChild(el)
  })

  const highlights = qs('#pHighlights')
  highlights.innerHTML = ''
  ;(p.highlights || []).forEach((h) => {
    const row = document.createElement('div')
    row.className = 'flex gap-2'
    row.innerHTML = `<span class="mt-1 h-2 w-2 rounded-full bg-slate-900"></span><span>${h}</span>`
    highlights.appendChild(row)
  })

  qs('#vName').textContent = v ? v.name : '-'
  const vMeta = qs('#vMeta')
  vMeta.innerHTML = ''
  const lines = [
    `城市：${v ? v.city : '-'}`,
    `联系方式：${v ? v.contact : '-'}`,
    `资质标签：${v && v.tags ? v.tags.join(' / ') : '-'}`,
  ]
  lines.forEach((t) => {
    const d = document.createElement('div')
    d.textContent = t
    vMeta.appendChild(d)
  })

  const isFav = state.channel.favorites.includes(p.id)
  const app = state.channel.applications[p.id]
  const appLabel = app ? (app.status === 'approved' ? '已通过' : app.status === 'rejected' ? '已拒绝' : '审核中') : '未申请'

  const appBadge = qs('#pAppBadge')
  if (appBadge) {
    const cls = app && app.status === 'approved' ? 'bg-emerald-50 text-emerald-700' : app && app.status === 'rejected' ? 'bg-rose-50 text-rose-700' : app && app.status === 'pending' ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-700'
    appBadge.className = `inline-flex rounded-full px-2 py-1 text-xs font-medium ${cls}`
    appBadge.textContent = appLabel
  }

  const primaryFav = qs('#primaryFav')
  if (primaryFav) primaryFav.textContent = isFav ? '取消收藏' : '收藏'

  const primaryApply = qs('#primaryApply')
  if (primaryApply) {
    primaryApply.textContent = isChannel ? `申请分销（${appLabel}）` : '申请分销'
    primaryApply.disabled = !isChannel
    if (!isChannel) {
      primaryApply.className = 'rounded-2xl bg-slate-300 px-4 py-2 text-sm font-medium text-white'
    }
  }

  function toggleFav() {
    const state2 = loadState()
    ensureChannelShape(state2)
    const idx = state2.channel.favorites.indexOf(p.id)
    if (idx >= 0) state2.channel.favorites.splice(idx, 1)
    else state2.channel.favorites.unshift(p.id)
    saveState(state2)
    window.location.reload()
  }

  function applyDistribution() {
    const state2 = loadState()
    ensureChannelShape(state2)
    if (!isChannel) {
      setToast('请切换到渠道商身份后再申请')
      return
    }
    const joinOk = channelJoinStatus(state2) === 'approved'
    if (!joinOk) {
      window.location.href = 'join.html'
      return
    }
    state2.channel.applications[p.id] = { status: 'pending', appliedAt: Date.now() }
    saveState(state2)
    window.location.reload()
  }

  if (primaryFav) primaryFav.addEventListener('click', toggleFav)
  if (primaryApply) primaryApply.addEventListener('click', applyDistribution)

  const copyLink = qs('#copyLink')
  if (copyLink) {
    copyLink.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(window.location.href)
        setToast('已复制页面链接')
      } catch {
        setToast('复制失败，请手动复制地址栏链接')
      }
    })
  }

  const consultBtn = qs('#consultBtn')
  if (consultBtn) {
    consultBtn.addEventListener('click', async () => {
      const text = v ? v.contact : ''
      try {
        await navigator.clipboard.writeText(text)
        setToast('已复制供应商联系方式')
      } catch {
        setToast(text ? `联系方式：${text}` : '暂无联系方式')
      }
    })
  }

  const actions = qs('#pActions')
  if (actions) {
    const goBackHref = isSupplier ? 'supplier.html' : 'channel.html'
    actions.innerHTML = `
      <a class="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-100" href="${goBackHref}">返回</a>
      <a class="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-100" href="join.html">查看入驻</a>
      <a class="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-100" href="channel.html">去渠道选品</a>
    `

    if (isSupplier) {
      actions.innerHTML += `
        <button id="supplierToggle" class="rounded-2xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800" type="button">${p.status === 'on' ? '下架该产品' : '上架该产品'}</button>
      `
      const btn = qs('#supplierToggle')
      btn.addEventListener('click', () => {
        const state2 = loadState()
        const p2 = findProduct(state2, p.id)
        if (!p2) return
        p2.status = p2.status === 'on' ? 'off' : 'on'
        saveState(state2)
        window.location.reload()
      })
    }

    if (isChannel) {
      actions.innerHTML += `
        <button id="sideFav" class="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium hover:bg-slate-100" type="button">${isFav ? '取消收藏' : '收藏该产品'}</button>
        <button id="sideApply" class="rounded-2xl bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800" type="button">申请分销（${appLabel}）</button>
      `
      qs('#sideFav').addEventListener('click', toggleFav)
      qs('#sideApply').addEventListener('click', applyDistribution)
    }
  }

  const galleryMain = qs('#pGalleryMain')
  const thumbs = qs('#pThumbs')
  if (galleryMain && thumbs) {
    const palette = [
      'from-slate-100 to-slate-50',
      'from-emerald-100 to-emerald-50',
      'from-indigo-100 to-indigo-50',
      'from-amber-100 to-amber-50',
    ]
    const imgs = (p.tags && p.tags.length ? p.tags.slice(0, 4) : ['产品图', '细节图', '场景图', '包装图']).map((t, i) => ({
      key: `${p.id}_${i}`,
      title: t,
      gradient: palette[i % palette.length],
    }))

    function renderMain(item) {
      galleryMain.innerHTML = `
        <div class="flex h-full w-full items-center justify-center bg-gradient-to-br ${item.gradient}">
          <div class="text-center">
            <div class="text-3xl font-semibold text-slate-900/80">${p.name.slice(0, 2)}</div>
            <div class="mt-2 text-sm text-slate-600">${item.title}</div>
          </div>
        </div>
      `
    }

    thumbs.innerHTML = ''
    imgs.forEach((item, idx) => {
      const btn = document.createElement('button')
      btn.type = 'button'
      btn.className = `aspect-[16/10] overflow-hidden rounded-2xl border ${idx === 0 ? 'border-slate-900' : 'border-slate-200'} bg-gradient-to-br ${item.gradient}`
      btn.title = item.title
      btn.addEventListener('click', () => {
        qsa('button', thumbs).forEach((b) => b.className = b.className.replace('border-slate-900', 'border-slate-200'))
        btn.className = btn.className.replace('border-slate-200', 'border-slate-900')
        renderMain(item)
      })
      thumbs.appendChild(btn)
    })
    renderMain(imgs[0])
  }

  const specs = qs('#pSpecs')
  if (specs) {
    const specPairs = [
      ['产品编号', p.id],
      ['发货地', v ? v.city : '-'],
      ['建议渠道价', formatCny(Math.max(0, Number(p.price) - 20))],
      ['售后周期', '7x12 小时响应'],
      ['是否支持贴牌', v && v.tags && v.tags.includes('支持贴牌') ? '支持' : '可沟通'],
    ]
    specs.innerHTML = ''
    specPairs.forEach(([k, val]) => {
      const row = document.createElement('div')
      row.className = 'grid grid-cols-3 gap-3 rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm'
      row.innerHTML = `
        <div class="text-slate-600">${k}</div>
        <div class="col-span-2 font-medium text-slate-900">${val}</div>
      `
      specs.appendChild(row)
    })
  }

  const policy = qs('#pPolicy')
  if (policy) {
    const settle = Number(p.commission) >= 15 ? 'T+7' : 'T+15'
    const minOrder = Number(p.price) >= 1000 ? '2 台起' : '5 台起'
    const policyItems = [
      ['佣金结算', `${settle}（示例）`],
      ['申请门槛', '渠道商入驻通过后可申请'],
      ['起批/起订', minOrder],
      ['区域保护', v && v.tags && v.tags.includes('区域保护') ? '支持（需审核）' : '可申请'],
    ]
    policy.innerHTML = ''
    policyItems.forEach(([k, val]) => {
      const row = document.createElement('div')
      row.className = 'grid grid-cols-3 gap-3 rounded-2xl border border-slate-200 bg-white p-4 text-sm'
      row.innerHTML = `
        <div class="text-slate-600">${k}</div>
        <div class="col-span-2 font-medium text-slate-900">${val}</div>
      `
      policy.appendChild(row)
    })
  }

  const qual = qs('#pQual')
  if (qual) {
    const items = [
      '支持开票与合同（示例）',
      '平台担保：申请后可追踪状态（示例）',
      '售后支持：提供安装/培训物料（示例）',
    ]
    qual.innerHTML = ''
    items.forEach((t) => {
      const row = document.createElement('div')
      row.className = 'flex gap-2'
      row.innerHTML = `<span class="mt-1 h-2 w-2 rounded-full bg-slate-900"></span><span>${t}</span>`
      qual.appendChild(row)
    })
  }

  const related = qs('#relatedGrid')
  if (related) {
    const pool = state.products.filter((x) => x.status === 'on' && x.id !== p.id)
    const sameVendor = pool.filter((x) => x.vendorId === p.vendorId)
    const others = pool.filter((x) => x.vendorId !== p.vendorId)
    const picks = sameVendor.concat(others).slice(0, 4)

    if (picks.length === 0) {
      related.innerHTML = '<div class="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600 sm:col-span-2 lg:col-span-4">暂无可推荐的相关产品。</div>'
    } else {
      related.innerHTML = ''
      picks.forEach((rp) => {
        const rv = findVendor(state, rp.vendorId)
        const card = document.createElement('a')
        card.href = `product.html?id=${encodeURIComponent(rp.id)}`
        card.className = 'rounded-3xl border border-slate-200 bg-white p-5 hover:bg-slate-50'
        card.innerHTML = `
          <div class="aspect-[16/10] overflow-hidden rounded-2xl border border-slate-200 bg-gradient-to-br from-slate-100 to-slate-50"></div>
          <div class="mt-4 text-sm font-medium">${rp.name}</div>
          <div class="mt-1 text-xs text-slate-500">供应商：${rv ? rv.name : '-'}</div>
          <div class="mt-3 flex items-center justify-between text-sm">
            <span class="font-semibold">${formatCny(rp.price)}</span>
            <span class="text-slate-600">佣金 ${Number(rp.commission).toFixed(0)}%</span>
          </div>
        `
        related.appendChild(card)
      })
    }
  }

  const copyBtn = qs('#copyContact')
  copyBtn.addEventListener('click', async () => {
    const text = v ? v.contact : ''
    try {
      await navigator.clipboard.writeText(text)
      setToast('已复制联系方式')
    } catch {
      setToast(text ? `联系方式：${text}` : '暂无联系方式')
    }
  })
}

function init() {
  mountRoleBadge()
  mountSwitchRole()
  mountGlobalReset()
  const page = document.body.getAttribute('data-page')
  if (page === 'index') initIndex()
  if (page === 'join') initJoin()
  if (page === 'supplier') initSupplier()
  if (page === 'channel') initChannel()
  if (page === 'product') initProduct()
}

document.addEventListener('DOMContentLoaded', init)
