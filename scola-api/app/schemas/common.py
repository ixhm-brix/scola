from typing import Generic, TypeVar
from pydantic import BaseModel, ConfigDict

T = TypeVar("T")


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class Page(BaseModel, Generic[T]):
    data: list[T]
    total: int
    page: int
    limit: int
    pages: int


def make_page(data: list[T], total: int, page: int, limit: int) -> Page[T]:
    pages = (total + limit - 1) // limit if limit else 1
    return Page[T](data=data, total=total, page=page, limit=limit, pages=pages)
