const BOOKS_KEY = 'readingList';
const FILTER_KEY = 'readingListFilter';
const DRAFT_KEY = 'readingListDraft';

const form = document.querySelector('#book-form');
const titleInput = document.querySelector('#book-title');
const bookList = document.querySelector('#book-list');
const message = document.querySelector('#message');
const filterButtons = document.querySelectorAll('.filter');

let books = [];
let currentFilter = 'all';

function showMessage(text, type = 'info') {
  message.textContent = text;
  message.className = type;
}

function isValidBook(book) {
  return book !== null && typeof book === 'object' && !Array.isArray(book)
    && (typeof book.id === 'string' || typeof book.id === 'number')
    && String(book.id).length > 0
    && typeof book.title === 'string' && book.title.trim().length > 0
    && typeof book.read === 'boolean';
}

function saveBooks() {
  try {
    localStorage.setItem(BOOKS_KEY, JSON.stringify(books));
  } catch (error) {
    showMessage('Не удалось сохранить список в localStorage. Работа продолжается в памяти.', 'warning');
  }
}

function loadBooks() {
  try {
    const saved = localStorage.getItem(BOOKS_KEY);
    if (saved === null) {
      books = [];
      return;
    }
    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed) || !parsed.every(isValidBook)) {
      throw new Error('Некорректная структура списка');
    }
    books = parsed;
  } catch (error) {
    books = [];
    showMessage('Предупреждение: список повреждён или имеет неверный формат. Открыт пустой список.', 'warning');
  }
}

function loadFilter() {
  try {
    const saved = localStorage.getItem(FILTER_KEY);
    currentFilter = ['all', 'unread', 'read'].includes(saved) ? saved : 'all';
  } catch (error) {
    currentFilter = 'all';
    showMessage('Не удалось прочитать фильтр. Выбран режим «Все».', 'warning');
  }
}

function saveFilter() {
  try {
    localStorage.setItem(FILTER_KEY, currentFilter);
  } catch (error) {
    showMessage('Не удалось сохранить выбранный фильтр.', 'warning');
  }
}

function saveDraft() {
  try {
    sessionStorage.setItem(DRAFT_KEY, titleInput.value);
  } catch (error) {
    showMessage('Не удалось сохранить черновик в sessionStorage.', 'warning');
  }
}

function restoreDraft() {
  try {
    const draft = sessionStorage.getItem(DRAFT_KEY);
    titleInput.value = draft === null ? '' : draft;
  } catch (error) {
    titleInput.value = '';
    showMessage('Не удалось восстановить черновик.', 'warning');
  }
}

function clearDraft() {
  try {
    sessionStorage.removeItem(DRAFT_KEY);
  } catch (error) {
    showMessage('Не удалось удалить черновик.', 'warning');
  }
}

function renderBooks() {
  bookList.replaceChildren();
  filterButtons.forEach((button) => {
    const active = button.dataset.filter === currentFilter;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });

  let visible = books;
  if (currentFilter === 'unread') visible = books.filter((book) => !book.read);
  if (currentFilter === 'read') visible = books.filter((book) => book.read);

  if (visible.length === 0) {
    const empty = document.createElement('p');
    empty.className = 'empty';
    empty.textContent = 'В этом списке пока нет записей.';
    bookList.append(empty);
    return;
  }

  visible.forEach((book) => {
    const item = document.createElement('article');
    item.className = book.read ? 'book-item read' : 'book-item';

    const main = document.createElement('div');
    main.className = 'book-main';
    const status = document.createElement('span');
    status.className = 'status';
    status.setAttribute('aria-hidden', 'true');
    const title = document.createElement('p');
    title.className = 'book-title';
    title.textContent = book.title;
    main.append(status, title);

    const actions = document.createElement('div');
    actions.className = 'book-actions';
    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'primary';
    toggle.textContent = book.read ? 'К прочтению' : 'Прочитано';
    toggle.addEventListener('click', () => toggleBook(book.id));

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.className = 'danger';
    remove.textContent = 'Удалить';
    remove.addEventListener('click', () => deleteBook(book.id));

    actions.append(toggle, remove);
    item.append(main, actions);
    bookList.append(item);
  });
}

function addBook(title) {
  books.push({
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    title,
    read: false
  });
  saveBooks();
  renderBooks();
}

function toggleBook(id) {
  books = books.map((book) => book.id === id ? { ...book, read: !book.read } : book);
  saveBooks();
  renderBooks();
}

function deleteBook(id) {
  books = books.filter((book) => book.id !== id);
  saveBooks();
  renderBooks();
  showMessage('Запись удалена.', 'success');
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const title = titleInput.value.trim();
  if (!title) {
    showMessage('Введите название. Пустые записи не добавляются.', 'error');
    return;
  }
  addBook(title);
  titleInput.value = '';
  clearDraft();
  showMessage('Запись добавлена.', 'success');
  titleInput.focus();
});

titleInput.addEventListener('input', saveDraft);
filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    currentFilter = button.dataset.filter;
    saveFilter();
    renderBooks();
  });
});

loadBooks();
loadFilter();
restoreDraft();
renderBooks();
