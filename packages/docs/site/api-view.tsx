// The API reference of a component page: one block per export, generated from source.
import { trustedMarkup, type TemplateResult } from '@ketvietlab/ketjs-view'
import { Badge } from 'faifo-design'
import { escapeHtml, highlight, inline } from './markdown.mjs'
import type { ApiEntry, ApiMember } from './api.mjs'

/** Where each exported type is documented, so a type name in a table links to it. */
export type TypeLinks = ReadonlyMap<string, string>

/** A type as written in source, with the names of documented types linked. */
const typeCode = (type: string, links: TypeLinks, here: string): TemplateResult => {
  const html = escapeHtml(type).replace(/\b[A-Z][A-Za-z0-9]+\b/gu, (name) => {
    const route = links.get(name)
    if (!route) return name
    return `<a href="${route === here ? '' : route}#type-${name}">${name}</a>`
  })
  return <code class="api-type">{trustedMarkup(html)}</code>
}

const Description = ({ text }: { text: string }) =>
  text ? <>{trustedMarkup(inline(text))}</> : <span class="api-none">–</span>

const Members = (props: { members: readonly ApiMember[]; links: TypeLinks; here: string; label: string }) => (
  <div class="table-scroll" tabindex="0" role="region" aria-label={props.label}>
    <table class="api-table">
      <thead>
        <tr>
          <th scope="col">Property</th>
          <th scope="col">Description</th>
          <th scope="col">Type</th>
          <th scope="col">Default</th>
        </tr>
      </thead>
      <tbody>
        {props.members.map((member) => (
          <tr data-deprecated={member.deprecated ? 'true' : null}>
            <th scope="row">
              <code class="api-name">{member.name}</code>
              {member.required && <span class="api-required">required</span>}
            </th>
            <td>
              {member.deprecated && (
                <p class="api-deprecated">
                  <Badge label="Deprecated" tone="warning" /> {trustedMarkup(inline(member.deprecated))}
                </p>
              )}
              <Description text={member.description} />
            </td>
            <td>{typeCode(member.type, props.links, props.here)}</td>
            <td>
              {member.defaultValue ? <code>{member.defaultValue}</code> : <span class="api-none">–</span>}
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  </div>
)

const Deprecated = ({ entry }: { entry: ApiEntry }): TemplateResult =>
  entry.deprecated ? (
    <p class="api-deprecated">
      <Badge label="Deprecated" tone="warning" /> {trustedMarkup(inline(entry.deprecated))}
    </p>
  ) : (
    <></>
  )

const Value = (props: { entry: ApiEntry; links: TypeLinks; here: string }) => {
  const { entry } = props
  const id = `api-${entry.name}`
  const kind = entry.kind === 'component' ? 'Component' : entry.kind === 'function' ? 'Function' : 'Constant'
  return (
    <section class="api-entry" aria-labelledby={id}>
      <h3 id={id}>
        <a class="heading-anchor" href={`#${id}`} aria-label={`Link to ${entry.name}`}>
          #
        </a>
        <code>{entry.name}</code>
        <span class="api-kind">{kind}</span>
      </h3>
      <Deprecated entry={entry} />
      {entry.description && <p>{trustedMarkup(inline(entry.description))}</p>}
      {entry.kind === 'component' ? (
        entry.members.length ? (
          <Members
            members={entry.members}
            links={props.links}
            here={props.here}
            label={`${entry.name} properties`}
          />
        ) : (
          <p class="api-empty">This component takes no properties.</p>
        )
      ) : (
        <>
          {trustedMarkup(
            highlight(
              entry.kind === 'function'
                ? `function ${entry.name}${entry.signature.replace(/\) => ([^)]*)$/u, '): $1')}`
                : `const ${entry.name} = ${entry.signature}`,
              'typescript',
            ),
          )}
          {entry.parameters.length > 0 && (
            <div class="table-scroll" tabindex="0" role="region" aria-label={`${entry.name} parameters`}>
              <table class="api-table">
                <thead>
                  <tr>
                    <th scope="col">Parameter</th>
                    <th scope="col">Type</th>
                  </tr>
                </thead>
                <tbody>
                  {entry.parameters.map((parameter) => (
                    <tr>
                      <th scope="row">
                        <code class="api-name">{parameter.name}</code>
                        {!parameter.optional && <span class="api-required">required</span>}
                      </th>
                      <td>{typeCode(parameter.type, props.links, props.here)}</td>
                    </tr>
                  ))}
                  {entry.returns && (
                    <tr>
                      <th scope="row">Returns</th>
                      <td>{typeCode(entry.returns, props.links, props.here)}</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  )
}

const TypeEntry = (props: {
  entry: ApiEntry
  links: TypeLinks
  here: string
  propsOf: string | undefined
}) => {
  const { entry } = props
  const id = `type-${entry.name}`
  return (
    <section class="api-entry api-type-entry" aria-labelledby={id}>
      <h4 id={id}>
        <a class="heading-anchor" href={`#${id}`} aria-label={`Link to ${entry.name}`}>
          #
        </a>
        <code>{entry.name}</code>
      </h4>
      <Deprecated entry={entry} />
      {entry.description && <p>{trustedMarkup(inline(entry.description))}</p>}
      {props.propsOf ? (
        <p class="api-empty">
          The properties of <a href={`#api-${props.propsOf}`}>{props.propsOf}</a>, listed above.
        </p>
      ) : entry.members.length ? (
        <Members
          members={entry.members}
          links={props.links}
          here={props.here}
          label={`${entry.name} members`}
        />
      ) : (
        trustedMarkup(highlight(entry.signature, 'typescript'))
      )}
    </section>
  )
}

export const ApiReference = (props: { entries: readonly ApiEntry[]; links: TypeLinks; here: string }) => {
  const values = props.entries.filter((entry) => entry.kind !== 'type')
  const types = props.entries.filter((entry) => entry.kind === 'type')
  // A props type repeats its component's table; it points there instead.
  const propsOf = new Map(
    values
      .filter((entry) => entry.kind === 'component' && entry.propsType)
      .map((entry) => [(entry.propsType as string).replace(/<.*$/u, ''), entry.name] as const),
  )
  return (
    <section class="api" aria-labelledby="api">
      <h2 id="api">
        <a class="heading-anchor" href="#api" aria-label="Link to API">
          #
        </a>
        API
      </h2>
      <p class="api-note">
        Generated from the package source. A property without a description has none in the source yet.
      </p>
      {values.map((entry) => (
        <Value entry={entry} links={props.links} here={props.here} />
      ))}
      {types.length > 0 && (
        <>
          <h3 id="api-types">
            <a class="heading-anchor" href="#api-types" aria-label="Link to Types">
              #
            </a>
            Types
          </h3>
          {types.map((entry) => (
            <TypeEntry
              entry={entry}
              links={props.links}
              here={props.here}
              propsOf={propsOf.get(entry.name)}
            />
          ))}
        </>
      )}
    </section>
  )
}
