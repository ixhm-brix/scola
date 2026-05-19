def test_imports():
    from app.main import app
    assert app.title == "Scola API"
