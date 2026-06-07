#!/usr/bin/env python3
"""
browser_use_scrape.py
AbhiSilks wrapper for browser-use price intelligence scraping.
Usage: python browser_use_scrape.py --urls "url1,url2" --category "Kanjivaram"
Output: JSON array of price data to stdout
"""

import sys
import json
import argparse
import asyncio
import os

PRICE_EXTRACTION_TASK = """
Navigate to the given URL and extract saree/silk product prices.
For each visible product in the {category} category, extract:
- product name
- current price (as a number)
- discounted price if shown (as a number, or null)
- fabric type if shown

Return ONLY a JSON array like:
[{{"name":"product name","price":2500,"discount_price":null,"fabric":"Pure Silk"}}]

Do not log in. Do not click ads. Close popups. Extract up to 20 products.
"""

async def scrape_url(url: str, category: str, llm) -> dict:
    try:
        from browser_use import Agent
        from browser_use.browser.browser import Browser, BrowserConfig

        browser = Browser(config=BrowserConfig(headless=True))
        agent   = Agent(
            task=PRICE_EXTRACTION_TASK.format(category=category),
            llm=llm,
            browser=browser,
        )
        result = await agent.run(max_steps=8)
        await browser.close()

        # Try to parse JSON from result
        result_text = str(result.final_result() or "")
        # Find JSON array in result
        start = result_text.find("[")
        end   = result_text.rfind("]")
        if start != -1 and end != -1:
            products = json.loads(result_text[start:end+1])
        else:
            products = []

        return {
            "source_url":   url,
            "products":     products[:20],
            "price_range":  {
                "min": min((p.get("price") or 0 for p in products), default=None),
                "max": max((p.get("price") or 0 for p in products), default=None),
            } if products else {"min": None, "max": None},
            "total_products_visible": len(products),
            "extracted_at": __import__("datetime").datetime.utcnow().isoformat(),
        }

    except ImportError:
        return {"source_url": url, "error": "browser-use not installed", "products": []}
    except Exception as e:
        return {"source_url": url, "error": str(e), "products": []}


async def main_async(urls: list, category: str):
    try:
        from langchain_ollama import ChatOllama
        llm = ChatOllama(
            model=os.environ.get("OLLAMA_MODEL", "deepseek-r1"),
            base_url=os.environ.get("OLLAMA_BASE_URL", "http://localhost:11434"),
        )
    except ImportError:
        try:
            from langchain_openai import ChatOpenAI
            llm = ChatOpenAI(
                base_url=os.environ.get("OLLAMA_BASE_URL", "http://localhost:11434") + "/v1",
                api_key="ollama",
                model=os.environ.get("OLLAMA_MODEL", "deepseek-r1"),
            )
        except ImportError:
            print(json.dumps([{"error": "Install: pip install langchain-ollama browser-use"}]))
            sys.exit(1)

    tasks   = [scrape_url(url, category, llm) for url in urls]
    results = await asyncio.gather(*tasks)
    print(json.dumps(list(results)))


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--urls",     required=True, help="Comma-separated URLs")
    parser.add_argument("--category", default="saree", help="Product category to look for")
    args = parser.parse_args()

    urls = [u.strip() for u in args.urls.split(",") if u.strip()]
    if not urls:
        print(json.dumps([])); return

    asyncio.run(main_async(urls, args.category))

if __name__ == "__main__":
    main()
