'use client';
import styles from '../../styles/page.module.css';
import { usePathname } from 'next/navigation';
import { useState, useRef } from 'react';
import {
  FileType,
  License,
  PackageVersion,
  PluginFile,
  pluginFormats,
  PluginType,
  pluginTypes,
  RegistryType,
} from '@open-audio-stack/core';

import Header from '../../components/header';
import Selector from '../../components/selector';
import Details from '../../components/details';
import Files from '../../components/files';
import Editor from '../../components/editor';

const ROOT_URL = `https://open-audio-stack.github.io/open-audio-stack-registry`;
const PKG_FORMATS = pluginFormats;
const PKG_TYPE: RegistryType = RegistryType.Plugins;
const PKG_TYPES = pluginTypes;

function getBlankFile(): PluginFile {
  return {
    architectures: [],
    contains: [],
    sha256: '',
    systems: [],
    size: 0,
    type: FileType.Archive,
    url: '',
  };
}

function getBlankPackageVersion(): PackageVersion {
  return {
    name: '',
    author: '',
    description: '',
    type: PluginType.Instrument,
    license: License.GNUGeneralPublicLicensev3,
    tags: [],
    url: '',
    audio: '',
    image: '',
    date: '',
    changes: '',
    files: [getBlankFile()],
  };
}

export default function Home() {
  const pathname = usePathname();
  const [form, setForm] = useState<PackageVersion>(getBlankPackageVersion());
  const [selectedPkg, setSelectedPkg] = useState<string>('');
  const [version, setVersion] = useState<string | undefined>(undefined);

  // Bumped whenever a template finishes loading (or is cleared): the Editor is remounted per load
  // so its "touched" baseline is exactly the freshly loaded form, even for same-version templates.
  const [loadKey, setLoadKey] = useState(0);
  const [loadError, setLoadError] = useState<string | null>(null);
  // Ignore responses that arrive after a newer selection was made (select A then B quickly).
  const reqId = useRef(0);

  const handleSelectPkg = (pkg: string) => {
    const id = ++reqId.current;
    setSelectedPkg(pkg);
    setLoadError(null);
    if (pkg) {
      fetch(`${ROOT_URL}/${PKG_TYPE}/${pkg}/`)
        .then(res => {
          if (!res.ok) throw new Error(`HTTP ${res.status}`);
          return res.json();
        })
        .then((data: PackageVersion) => {
          if (id !== reqId.current) return;
          // Remove calculated field.
          delete data.verified;
          setForm(data);
          setVersion(pkg.split('/').pop());
          setLoadKey(key => key + 1);
        })
        .catch(err => {
          if (id === reqId.current) setLoadError(`Could not load ${pkg}: ${String(err)}`);
        });
    } else {
      setForm(getBlankPackageVersion());
      setVersion(undefined);
      setLoadKey(key => key + 1);
    }
  };

  return (
    <div className={styles.page}>
      <Header pathname={pathname} />
      <main className={styles.section} id="main-content" tabIndex={-1}>
        <section className={styles.mainColumns} aria-labelledby="form-title">
          <div className={styles.card}>
            <h1 className={styles.hidden} id="form-title">
              Add plugin
            </h1>
            <Selector
              selectedPkg={selectedPkg}
              setSelectedPkg={handleSelectPkg}
              setVersion={setVersion}
              url={`${ROOT_URL}/${PKG_TYPE}`}
              includeBlankTemplate
              blankLabel="Select a template"
            />
            <Details form={form} pkgTypes={PKG_TYPES} setForm={setForm} version={version} setVersion={setVersion} />
          </div>
          <div className={styles.card}>
            <Files form={form} pkgFormats={PKG_FORMATS} setForm={setForm} />
          </div>
          <div className={`${styles.card} ${styles.metadata}`}>
            {loadError && <p role="alert">{loadError}</p>}
            <Editor key={loadKey} form={form} pkgType={PKG_TYPE} setForm={setForm} version={version} />
          </div>
        </section>
      </main>
    </div>
  );
}
