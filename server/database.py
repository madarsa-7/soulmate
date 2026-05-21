import os
import psycopg2
from psycopg2 import pool
from psycopg2.extras import RealDictCursor
from pgvector.psycopg2 import register_vector
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL", "postgresql://postgres:postgres@localhost:5432/soulmate_agi")

connection_pool = None


def get_pool():
    global connection_pool
    if connection_pool is None:
        connection_pool = psycopg2.pool.ThreadedConnectionPool(
            minconn=2,
            maxconn=10,
            dsn=DATABASE_URL
        )
    return connection_pool


def get_connection():
    conn = get_pool().getconn()
    register_vector(conn)
    return conn


def release_connection(conn):
    get_pool().putconn(conn)


def init_db():
    """Initialize database schema from schema.sql, then migrate orphaned messages."""
    conn = get_connection()
    try:
        with conn.cursor() as cur:
            schema_path = os.path.join(os.path.dirname(__file__), "schema.sql")
            with open(schema_path, "r") as f:
                cur.execute(f.read())
            conn.commit()
        print("✅ Database schema initialized successfully")

        # Migrate: create chat_sessions for any orphaned session_ids
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute("""
                SELECT DISTINCT m.session_id
                FROM messages m
                LEFT JOIN chat_sessions cs ON cs.id = m.session_id
                WHERE m.session_id IS NOT NULL AND cs.id IS NULL
            """)
            orphans = cur.fetchall()
            for row in orphans:
                sid = row["session_id"]
                # Use the first user message as the title
                cur.execute("""
                    SELECT content, created_at FROM messages
                    WHERE session_id = %s AND role = 'user'
                    ORDER BY created_at ASC LIMIT 1
                """, (sid,))
                first_msg = cur.fetchone()
                title = "Old Chat"
                created = None
                if first_msg:
                    title = first_msg["content"][:60]
                    if len(first_msg["content"]) > 60:
                        title += "..."
                    created = first_msg["created_at"]

                if created:
                    cur.execute(
                        "INSERT INTO chat_sessions (id, title, created_at, updated_at) VALUES (%s, %s, %s, %s)",
                        (sid, title, created, created)
                    )
                else:
                    cur.execute(
                        "INSERT INTO chat_sessions (id, title) VALUES (%s, %s)",
                        (sid, title)
                    )
            conn.commit()
            if orphans:
                print(f"✅ Migrated {len(orphans)} orphaned session(s) into chat_sessions")
    except Exception as e:
        conn.rollback()
        print(f"❌ Database initialization error: {e}")
        raise
    finally:
        release_connection(conn)


def execute_query(query, params=None):
    conn = get_connection()
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(query, params)
            conn.commit()
            if cur.description:
                return cur.fetchall()
            return None
    except Exception as e:
        conn.rollback()
        raise e
    finally:
        release_connection(conn)


def execute_insert(query, params=None):
    conn = get_connection()
    try:
        with conn.cursor(cursor_factory=RealDictCursor) as cur:
            cur.execute(query, params)
            conn.commit()
            if cur.description:
                return cur.fetchone()
            return None
    except Exception as e:
        conn.rollback()
        raise e
    finally:
        release_connection(conn)
