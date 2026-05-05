const state = {
  currentUser: null,
  bookmarks: JSON.parse(localStorage.getItem("github_finder_bookmarks")) || [],
  isViewingBookmarks: false
};

const searchInput = document.getElementById("searchInput");
const searchBtn = document.getElementById("searchBtn");

const welcomeState = document.getElementById("welcomeState");
const loadingState = document.getElementById("loadingState");
const errorState = document.getElementById("errorState");
const resultsState = document.getElementById("resultsState");
const bookmarksState = document.getElementById("bookmarksState");

const errorMessage = document.getElementById("errorMessage");

const userAvatar = document.getElementById("userAvatar");
const userName = document.getElementById("userName");
const userLogin = document.getElementById("userLogin");
const userGithubLink = document.getElementById("userGithubLink"); 

const reposList = document.getElementById("reposList");

const bookmarkBtn = document.getElementById("bookmarkBtn");
const bookmarkCount = document.getElementById("bookmarkCount");

const bookmarksList = document.getElementById("bookmarksList");
const bookmarksToggleBtn = document.getElementById("bookmarksToggleBtn");

function hideAll() {
  [welcomeState, loadingState, errorState, resultsState, bookmarksState]
    .forEach(el => el.classList.add("hidden"));
}

function showWelcome() {
  hideAll();
  welcomeState.classList.remove("hidden");
}

function showLoading() {
  hideAll();
  loadingState.classList.remove("hidden");
}

function showError(msg) {
  hideAll();
  errorState.classList.remove("hidden");
  errorMessage.textContent = msg;
}

function showResults() {
  hideAll();
  resultsState.classList.remove("hidden");
  state.isViewingBookmarks = false;
}

function showBookmarks() {
  hideAll();
  bookmarksState.classList.remove("hidden");
  state.isViewingBookmarks = true;
  renderBookmarks();
}

function displayUser(user) {
  userAvatar.src = user.avatar_url;
  userName.textContent = user.name || user.login;

  userLogin.textContent = "@" + user.login;
  userGithubLink.href = user.html_url;
  userGithubLink.target = "_blank";
  userGithubLink.rel = "noopener noreferrer";

  updateBookmarkBtn(user.login);
  showResults();
}

function displayRepos(repos) {
  reposList.innerHTML = "";

  if (!repos.length) {
    reposList.innerHTML = "<p>Aucun repo</p>";
    return;
  }

  repos.forEach(repo => {
    const el = document.createElement("div");
    el.className = "repo-card";

    el.innerHTML = `
      <a href="${repo.html_url}" target="_blank">${repo.name}</a>
      <p>${repo.description || ""}</p>
      <span>⭐ ${repo.stargazers_count}</span>
    `;

    reposList.appendChild(el);
  });
}

async function fetchUser(username) {
  const res = await fetch(`https://api.github.com/users/${username}`);

  if (res.status === 404) throw new Error("Utilisateur introuvable");
  if (!res.ok) throw new Error("Erreur API");

  return res.json();
}

async function fetchRepos(username) {
  const res = await fetch(`https://api.github.com/users/${username}/repos?sort=stars&per_page=6`);

  if (!res.ok) throw new Error("Erreur repos");

  return res.json();
}

async function searchUser(username) {
  if (!username) return;

  showLoading();

  try {
    const [user, repos] = await Promise.all([
      fetchUser(username),
      fetchRepos(username)
    ]);

    state.currentUser = user;

    displayUser(user);
    displayRepos(repos);

  } catch (err) {
    showError(err.message);
  }
}

function isBookmarked(login) {
  return state.bookmarks.some(b => b.login === login);
}

function updateBookmarkBtn(login) {
  if (isBookmarked(login)) {
    bookmarkBtn.textContent = "✓ Saved";
    bookmarkBtn.classList.add("active");
  } else {
    bookmarkBtn.textContent = "+ Add";
    bookmarkBtn.classList.remove("active");
  }
}

function addBookmark(user) {
  if (isBookmarked(user.login)) return;

  state.bookmarks.push({
    login: user.login,
    name: user.name || user.login,
    avatar_url: user.avatar_url
  });

  saveBookmarks();
}

function removeBookmark(login) {
  state.bookmarks = state.bookmarks.filter(b => b.login !== login);
  saveBookmarks();
}

function toggleBookmark() {
  if (!state.currentUser) return;

  const login = state.currentUser.login;

  if (isBookmarked(login)) {
    removeBookmark(login);
  } else {
    addBookmark(state.currentUser);
  }

  updateBookmarkBtn(login);

  if (state.isViewingBookmarks) {
    renderBookmarks();
  }
}

function saveBookmarks() {
  localStorage.setItem("github_finder_bookmarks", JSON.stringify(state.bookmarks));
  bookmarkCount.textContent = state.bookmarks.length;
}

function renderBookmarks() {
  bookmarksList.innerHTML = "";

  if (!state.bookmarks.length) {
    bookmarksList.innerHTML = "<p>Aucun favori</p>";
    return;
  }

  state.bookmarks.forEach(user => {
    const item = document.createElement("div");
    item.className = "bookmark-item";

    item.innerHTML = `
      <img src="${user.avatar_url}" class="avatar"/>
      <span>${user.login}</span>
      <button class="view">Voir</button>
      <button class="remove">✕</button>
    `;

    item.querySelector(".view").addEventListener("click", () => {
      state.isViewingBookmarks = false;
      searchInput.value = user.login;
      searchUser(user.login);
    });

    item.querySelector(".remove").addEventListener("click", (e) => {
      e.stopPropagation();
      removeBookmark(user.login);
      renderBookmarks();
    });

    bookmarksList.appendChild(item);
  });
}
searchBtn.addEventListener("click", () => {
  searchUser(searchInput.value.trim());
});

searchInput.addEventListener("keydown", e => {
  if (e.key === "Enter") {
    searchUser(searchInput.value.trim());
  }
});

bookmarkBtn.addEventListener("click", toggleBookmark);

bookmarksToggleBtn.addEventListener("click", () => {
  state.isViewingBookmarks = !state.isViewingBookmarks;

  if (state.isViewingBookmarks) {
    showBookmarks();
    bookmarksToggleBtn.classList.add("active");
  } else {
    bookmarksToggleBtn.classList.remove("active");
    state.currentUser ? showResults() : showWelcome();
  }
});

(function init() {
  bookmarkCount.textContent = state.bookmarks.length;
  showWelcome();
})();