from typing import Any
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.dependencies import pagination_params
from app.schemas.common import Page, make_page


def crud_router(
    *,
    model: Any,
    out_schema: Any,
    create_schema: Any,
    update_schema: Any,
    deps_read: list | None = None,
    deps_write: list | None = None,
    pre_create=None,
) -> APIRouter:
    router = APIRouter()
    read_deps = deps_read or []
    write_deps = deps_write or []

    @router.get("", response_model=Page[out_schema], dependencies=read_deps)
    async def list_items(
        pg: dict = Depends(pagination_params),
        db: AsyncSession = Depends(get_db),
    ):
        total = await db.scalar(select(func.count()).select_from(model))
        rows = (
            await db.execute(
                select(model).order_by(model.created_at.desc()).offset(pg["offset"]).limit(pg["limit"])
            )
        ).scalars().all()
        return make_page(
            [out_schema.model_validate(r) for r in rows],
            total or 0,
            pg["page"],
            pg["limit"],
        )

    @router.get("/{item_id}", response_model=out_schema, dependencies=read_deps)
    async def get_item(item_id: UUID, db: AsyncSession = Depends(get_db)):
        obj = await db.get(model, item_id)
        if not obj:
            raise HTTPException(
                status.HTTP_404_NOT_FOUND,
                detail={"detail": "Not found", "code": "NOT_FOUND"},
            )
        return out_schema.model_validate(obj)

    @router.post("", response_model=out_schema, status_code=status.HTTP_201_CREATED, dependencies=write_deps)
    async def create_item(payload: create_schema, db: AsyncSession = Depends(get_db)):
        data = payload.model_dump(by_alias=False)
        if pre_create:
            data = pre_create(data)
        obj = model(**data)
        db.add(obj)
        await db.commit()
        await db.refresh(obj)
        return out_schema.model_validate(obj)

    @router.patch("/{item_id}", response_model=out_schema, dependencies=write_deps)
    async def update_item(item_id: UUID, payload: update_schema, db: AsyncSession = Depends(get_db)):
        obj = await db.get(model, item_id)
        if not obj:
            raise HTTPException(
                status.HTTP_404_NOT_FOUND,
                detail={"detail": "Not found", "code": "NOT_FOUND"},
            )
        for k, v in payload.model_dump(exclude_unset=True, by_alias=False).items():
            setattr(obj, k, v)
        await db.commit()
        await db.refresh(obj)
        return out_schema.model_validate(obj)

    @router.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT, dependencies=write_deps)
    async def delete_item(item_id: UUID, db: AsyncSession = Depends(get_db)):
        obj = await db.get(model, item_id)
        if not obj:
            raise HTTPException(
                status.HTTP_404_NOT_FOUND,
                detail={"detail": "Not found", "code": "NOT_FOUND"},
            )
        await db.delete(obj)
        await db.commit()
        return None

    return router
