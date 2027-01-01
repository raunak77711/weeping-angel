# Architecture

> Owner: wa-architect. Boring and deployable beats clever.

## Shape

```
<browser> -> <app/API> -> <database>
                      -> <external service>
```

## Stack

| Layer | Choice | Why | Fallback if it fails |
|---|---|---|---|

## Data model

<tables or collections, keys, relations, and what is indexed>

## Lanes

Each lane owns its folders, so parallel work does not collide.

| Lane | Owns (paths) | Depends on contract |
|---|---|---|

## Environment variables

| Name | Used by | Where to get it |
|---|---|---|

## Risks

| Risk | Early sign | Plan B |
|---|---|---|
