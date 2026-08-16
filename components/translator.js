const americanOnly = require('./american-only.js');
const americanToBritishSpelling = require('./american-to-british-spelling.js');
const americanToBritishTitles = require("./american-to-british-titles.js")
const britishOnly = require('./british-only.js')

class Translator {

  escapeRegex(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  matchCase(replacement, original) {
    if (original[0] === original[0].toUpperCase() && original[0] !== original[0].toLowerCase()) {
      return replacement.charAt(0).toUpperCase() + replacement.slice(1);
    }
    return replacement;
  }

  highlight(str) {
    return `<span class="highlight">${str}</span>`;
  }

  reverseDict(dict) {
    const reversed = {};
    for (const key of Object.keys(dict)) {
      reversed[dict[key]] = key;
    }
    return reversed;
  }

  replaceTerms(text, dict) {
    let result = text;
    let changed = false;

    const sortedKeys = Object.keys(dict).sort((a, b) => b.length - a.length);

    for (const key of sortedKeys) {
      const regex = new RegExp(`\\b${this.escapeRegex(key)}\\b`, 'gi');
      if (regex.test(result)) {
        changed = true;
      }
      result = result.replace(regex, (match) => this.highlight(this.matchCase(dict[key], match)));
    }

    return { result, changed };
  }

  replaceTitles(text, titleDict, reverse) {
    let result = text;
    let changed = false;

    for (const key of Object.keys(titleDict)) {
      const from = reverse ? titleDict[key] : key;
      const to = reverse ? key : titleDict[key];
      const trailingBoundary = /\w$/.test(from) ? '\\b' : '';
      const regex = new RegExp(`\\b${this.escapeRegex(from)}${trailingBoundary}`, 'gi');

      if (regex.test(result)) {
        changed = true;
      }

      const titled = to.charAt(0).toUpperCase() + to.slice(1);
      result = result.replace(regex, () => this.highlight(titled));
    }

    return { result, changed };
  }

  replaceTime(text, fromSeparator, toSeparator) {
    let changed = false;
    const regex = new RegExp(`\\b(\\d{1,2})${this.escapeRegex(fromSeparator)}(\\d{2})\\b`, 'g');

    const result = text.replace(regex, (match, h, m) => {
      changed = true;
      return this.highlight(`${h}${toSeparator}${m}`);
    });

    return { result, changed };
  }

  americanToBritish(text) {
    let result = text;
    let changed = false;

    const termDict = { ...americanOnly, ...americanToBritishSpelling };
    const termPass = this.replaceTerms(result, termDict);
    result = termPass.result;
    changed = changed || termPass.changed;

    const titlePass = this.replaceTitles(result, americanToBritishTitles, false);
    result = titlePass.result;
    changed = changed || titlePass.changed;

    const timePass = this.replaceTime(result, ':', '.');
    result = timePass.result;
    changed = changed || timePass.changed;

    return { text, translation: changed ? result : "Everything looks good to me!" };
  }

  britishToAmerican(text) {
    let result = text;
    let changed = false;

    const termDict = { ...britishOnly, ...this.reverseDict(americanToBritishSpelling) };
    const termPass = this.replaceTerms(result, termDict);
    result = termPass.result;
    changed = changed || termPass.changed;

    const titlePass = this.replaceTitles(result, americanToBritishTitles, true);
    result = titlePass.result;
    changed = changed || titlePass.changed;

    const timePass = this.replaceTime(result, '.', ':');
    result = timePass.result;
    changed = changed || timePass.changed;

    return { text, translation: changed ? result : "Everything looks good to me!" };
  }

  translate(text, locale) {
    if (locale === 'american-to-british') {
      return this.americanToBritish(text);
    } else if (locale === 'british-to-american') {
      return this.britishToAmerican(text);
    }
    return null;
  }
}

module.exports = Translator;
