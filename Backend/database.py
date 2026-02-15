# use sqlite and sqlachemy
# sqlite is built into python, sqlachemy provide a structured way to intereact with the database, instead of writing full query strings

from sqlalchemy import create_engine, Column, Integer, String, Float, Date
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from datetime import date as py_date

# create a local file for the database
SQLALCHEMY_DATABASE_URL = "sqlite:///./finance.db"

# create engine, the connect_args is required for sqlite to work with fastapi (by default sqlite only allows one thread to communicate with it)
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})

# Create session, a worker that carry the data to/fro database, session staged the changes, before commiting it
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Base, all database models will inherit from this class
Base = declarative_base()

# Model for the receipt
class Receipt(Base):
    __tablename__ = "receipts"

    id = Column(Integer, primary_key=True, index = True) # unique id for all entry
    merchant_name = Column(String)
    amount = Column(Float)
    currency = Column(String)
    category = Column(String)
    description = Column(String)
    date = Column(Date, default = py_date.today)
    type = Column(String, default = 'expense')

# function to create the table
def init_db():
    Base.metadata.create_all(bind=engine)