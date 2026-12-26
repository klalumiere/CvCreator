import { useEffect, useState } from 'react';
import React from 'react'
import './App.css';
import * as SelfModule from './App'; // Require to mock functions

const backendUrl = import.meta.env.VITE_CV_CREATOR_BACKEND_URL ?? ".";

let initialized =  false

interface UiTexts {
  languageCode: string;
  loadingFailed: string;
  toggleTheme: string;
}

const englishTexts: UiTexts = {
  languageCode: "en",
  loadingFailed: "The CV could not be loaded. Please try again later.",
  toggleTheme: "Toggle dark mode",
}

// The keys are the language values of the data files
const languageToUiTexts: Record<string, UiTexts | undefined> = {
  english: englishTexts,
  french: {
    languageCode: "fr",
    loadingFailed: "Le CV n'a pas pu être chargé. Veuillez réessayer plus tard.",
    toggleTheme: "Activer ou désactiver le mode sombre",
  },
}


export interface Tag {
  label: string;
  value: string;
}

export interface LocalizedMenu {
  default?: boolean;
  label: string;
  languageLabel: string;
  tagsLabel: string;
  tags: Tag[];
}

export interface LanguageToLocalizedMenu {
  [Key: string]: LocalizedMenu;
}


function createTagsSetFromLocalizedMenu(menu: LocalizedMenu): Set<string> {
  if(!menu) {
    return new Set()
  }
  return new Set(menu.tags.map(tag => tag.value))
}

export async function fetchCv(language: string, tags: Set<string>): Promise<string> {
  if(!language) {
    return Promise.resolve("")
  }
  const response = await fetch(`${backendUrl}/cvcreator?language=${language}&tags=${joinTags(tags)}`);
  throwIfFailed(response)
  const data = await response.text();
  return data;
}

export async function fetchMenus(): Promise<LanguageToLocalizedMenu> {
  const response = await fetch(`${backendUrl}/cvcreator/menus`);
  throwIfFailed(response)
  const data = await response.json();
  return data;
}

function throwIfFailed(response: Response) {
  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}`)
  }
}

export function joinTags(tags: Set<string>) {
  return Array.from(tags).join(",")
}

function getDefaultLanguageKey(menus: LanguageToLocalizedMenu): string {
  const firstKey = Object.keys(menus).find(Boolean)
  return Object.entries(menus)
    .filter(([, menu]) => menu.default === true)
    .reduce((accumulator, [key, ]) => key, firstKey) ?? ""
}

export function toggleTheme() {
  const root = document.documentElement
  const systemTheme = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"
  const newTheme = (root.dataset.theme ?? systemTheme) === "dark" ? "light" : "dark"
  root.dataset.theme = newTheme
  try {
    localStorage.setItem("theme", newTheme) // Read in `index.html`
  } catch { /* Storage is unavailable: the choice only lasts until the page is reloaded */ }
}

export function resetInitializedForTests() {
  initialized = false
}


export function App() {
  const [menus, setMenus] = useState<LanguageToLocalizedMenu>({})
  const [languageKey, setLanguageKey] = useState("")
  const [tags, setTags] = useState<Set<string>>(new Set())
  const [cv, setCv] = useState("")
  const [loadingFailed, setLoadingFailed] = useState(false)

  useEffect(() => {
    if (!initialized) {
      setMenus({})
      SelfModule.fetchMenus().then(data => setMenus(data)).catch(() => setLoadingFailed(true))
      initialized = true
    }
  }, []);
  useEffect(() => setLanguageKey(getDefaultLanguageKey(menus)), [menus]);
  useEffect(() => setTags(createTagsSetFromLocalizedMenu(menus[languageKey])), [languageKey, menus]);
  useEffect(() => {
    if (!languageKey) {
      return undefined
    }
    let stale = false // Responses can arrive out of order: only the latest request counts
    SelfModule.fetchCv(languageKey, tags)
      .then(data => {
        if (!stale) {
          setCv(data)
          setLoadingFailed(false)
        }
      })
      .catch(() => {
        if (!stale) {
          setLoadingFailed(true)
        }
      })
    return () => { stale = true }
  }, [languageKey, tags]);
  useEffect(() => {
    if (languageKey) {
      document.documentElement.lang = languageToUiTexts[languageKey]?.languageCode ?? ""
    }
  }, [languageKey]);
  useEffect(() => {
    // Browsers use the title as the default file name when printing to PDF
    const name = document.querySelector(".Cv h1")?.textContent
    document.title = name ? `${name} - CV` : "CvCreator"
  }, [cv, loadingFailed]);


  function onLanguageChange(event: React.ChangeEvent<HTMLInputElement>) {
    setLanguageKey(event.target.value);
  }

  function onTagChange(event: React.ChangeEvent<HTMLInputElement>) {
    const newTags = new Set(tags)
    if(event.target.checked) {
      newTags.add(event.target.id)
    } else {
      newTags.delete(event.target.id)
    }
    setTags(newTags)
  }


  const menu = menus[languageKey]
  const uiTexts = languageToUiTexts[languageKey] ?? englishTexts
  const renderedLanguages = Object.keys(menus).sort().map(key =>
    <label key={key}>
      <input
        checked={languageKey === key}
        data-testid={`language-input-${menus[key].label}`}
        name="language"
        onChange={onLanguageChange}
        type="radio"
        value={key}
      />
      <span>{menus[key].label}</span>
    </label>
  )
  const renderedTags = menu?.tags.map(tag =>
    <label key={tag.value}>
      <input
        checked={tags.has(tag.value)}
        data-testid={`tag-input-${tag.value}`}
        id={tag.value}
        onChange={onTagChange}
        type="checkbox"
      />
      <span>{tag.label}</span>
    </label>
  )


  return (
    <div className="Container">
      <div className="Menu">
        {menu && <>
          <fieldset>
            <legend>{menu.languageLabel}</legend>
            <div className="Options">{renderedLanguages}</div>
          </fieldset>
          <fieldset>
            <legend>{menu.tagsLabel}</legend>
            <div className="Options">{renderedTags}</div>
          </fieldset>
        </>}
        <button aria-label={uiTexts.toggleTheme} className="ThemeToggle" onClick={toggleTheme} title={uiTexts.toggleTheme} type="button">
          <svg aria-hidden="true" height="20" viewBox="0 0 20 20" width="20">
            <circle cx="10" cy="10" fill="none" r="7.25" stroke="currentColor" strokeWidth="1.5"/>
            <path d="M10 2.75a7.25 7.25 0 0 1 0 14.5z" fill="currentColor"/>
          </svg>
        </button>
      </div>
      {loadingFailed
        ? <main className="Cv"><p role="alert">{uiTexts.loadingFailed}</p></main>
        : <main className="Cv" dangerouslySetInnerHTML={{ __html: cv }} />}
    </div>
  );
}
